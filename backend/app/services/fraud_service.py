import uuid
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.entities import (
    FraudReport, FraudEvidence, InvestigationDecision, ConfirmedFraudRecord,
    Appeal, FraudReportStatus, InvestigationOutcome, ConfirmedFraudStatus,
    AppealStatus, User
)
from app.services.audit_service import record_audit_log

def submit_fraud_report(
    db: Session,
    reporter_id: str,
    reported_company: str,
    incident_description: str,
    reported_recruiter_email: Optional[str] = None,
    evidence_text: Optional[str] = None
) -> FraudReport:
    report = FraudReport(
        reporter_id=reporter_id,
        reported_company=reported_company,
        reported_recruiter_email=reported_recruiter_email,
        incident_description=incident_description,
        evidence_text=evidence_text,
        status=FraudReportStatus.SUBMITTED.value
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    record_audit_log(
        db=db,
        action="FRAUD_REPORT_SUBMITTED",
        resource_type="fraud_report",
        resource_id=report.id,
        details=f"User {reporter_id} submitted fraud report against '{reported_company}'.",
        user_id=reporter_id
    )
    return report

def add_fraud_evidence(
    db: Session,
    report_id: str,
    file_name: str,
    file_path: str,
    file_type: str,
    user_id: str
) -> FraudEvidence:
    report = db.query(FraudReport).filter(FraudReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Fraud report not found")
    
    # Only reporter or admin can add evidence
    user = db.query(User).filter(User.id == user_id).first()
    if not user or (report.reporter_id != user_id and user.role != "admin"):
        raise HTTPException(status_code=403, detail="Forbidden: You cannot attach evidence to this report")

    evidence = FraudEvidence(
        report_id=report_id,
        file_name=file_name,
        file_path=file_path,
        file_type=file_type
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)

    record_audit_log(
        db=db,
        action="FRAUD_EVIDENCE_ATTACHED",
        resource_type="fraud_evidence",
        resource_id=evidence.id,
        details=f"Attached evidence {file_name} to report {report_id}.",
        user_id=user_id
    )
    return evidence

def record_investigation_decision(
    db: Session,
    admin_id: str,
    report_id: str,
    decision_outcome: str,
    rationale: str,
    fraud_type: Optional[str] = "Recruiter Impersonation & Forged Offer",
    public_summary: Optional[str] = None,
    evidence_summary: Optional[str] = None
) -> Tuple[InvestigationDecision, Optional[ConfirmedFraudRecord]]:
    """
    Mandatory Invariant:
    - Only confirmed decisions enter the confirmed fraud registry.
    - Unverified allegations are never published as confirmed fraud.
    """
    report = db.query(FraudReport).filter(FraudReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Fraud report not found")

    # Check for existing decision
    existing = db.query(InvestigationDecision).filter(InvestigationDecision.report_id == report_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="An investigation decision has already been recorded for this case")

    decision = InvestigationDecision(
        report_id=report_id,
        admin_id=admin_id,
        decision=decision_outcome,
        rationale=rationale
    )
    db.add(decision)
    db.flush()

    confirmed_record = None

    if decision_outcome == InvestigationOutcome.CONFIRMED.value:
        report.status = FraudReportStatus.CONFIRMED.value
        
        # Generate official case number
        case_count = db.query(ConfirmedFraudRecord).count() + 1
        case_number = f"OFF-FRD-2026-{case_count:04d}"

        pub_sum = public_summary or f"Confirmed recruitment fraud involving fake employment letters purported from '{report.reported_company}'."
        ev_sum = evidence_summary or f"Document analysis, domain validation, and employer confirmation established unauthorized identity misuse."

        confirmed_record = ConfirmedFraudRecord(
            case_number=case_number,
            report_id=report_id,
            decision_id=decision.id,
            entity_name=report.reported_company,
            fraud_type=fraud_type or "Recruitment Fraud",
            public_summary=pub_sum,
            evidence_summary=ev_sum,
            status=ConfirmedFraudStatus.ACTIVE.value
        )
        db.add(confirmed_record)
    else:
        report.status = FraudReportStatus.NOT_SUBSTANTIATED.value

    db.commit()
    db.refresh(decision)
    if confirmed_record:
        db.refresh(confirmed_record)

    record_audit_log(
        db=db,
        action="INVESTIGATION_DECISION_RECORDED",
        resource_type="investigation_decision",
        resource_id=decision.id,
        details=f"Admin {admin_id} recorded outcome '{decision_outcome}' on report {report_id}. Case: {confirmed_record.case_number if confirmed_record else 'N/A'}",
        user_id=admin_id
    )

    return decision, confirmed_record

def submit_appeal(
    db: Session,
    confirmed_record_id: str,
    appellant_name: str,
    appellant_email: str,
    appeal_grounds: str
) -> Appeal:
    record = db.query(ConfirmedFraudRecord).filter(ConfirmedFraudRecord.id == confirmed_record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Confirmed fraud record not found")

    appeal = Appeal(
        confirmed_record_id=confirmed_record_id,
        appellant_name=appellant_name,
        appellant_email=appellant_email,
        appeal_grounds=appeal_grounds,
        status=AppealStatus.APPEAL_SUBMITTED.value
    )
    db.add(appeal)
    
    # Mark confirmed record as appealed
    record.status = ConfirmedFraudStatus.APPEALED.value
    db.commit()
    db.refresh(appeal)

    record_audit_log(
        db=db,
        action="FRAUD_APPEAL_SUBMITTED",
        resource_type="appeal",
        resource_id=appeal.id,
        details=f"Appeal lodged against case {record.case_number} by {appellant_name} ({appellant_email}).",
        user_id=None
    )
    return appeal

def review_appeal(
    db: Session,
    appeal_id: str,
    admin_id: str,
    decision: str,  # UPHELD or OVERTURNED
    admin_notes: str
) -> Appeal:
    appeal = db.query(Appeal).filter(Appeal.id == appeal_id).first()
    if not appeal:
        raise HTTPException(status_code=404, detail="Appeal record not found")

    record = db.query(ConfirmedFraudRecord).filter(ConfirmedFraudRecord.id == appeal.confirmed_record_id).first()

    appeal.status = decision
    appeal.admin_notes = admin_notes
    appeal.reviewed_at = datetime.now(timezone.utc)

    if decision == AppealStatus.OVERTURNED.value and record:
        record.status = ConfirmedFraudStatus.OVERTURNED.value
    elif decision == AppealStatus.UPHELD.value and record:
        record.status = ConfirmedFraudStatus.ACTIVE.value

    db.commit()
    db.refresh(appeal)

    record_audit_log(
        db=db,
        action="FRAUD_APPEAL_RESOLVED",
        resource_type="appeal",
        resource_id=appeal.id,
        details=f"Admin {admin_id} resolved appeal {appeal_id} with outcome '{decision}'.",
        user_id=admin_id
    )
    return appeal

def get_confirmed_fraud_registry(db: Session, search: Optional[str] = None) -> List[ConfirmedFraudRecord]:
    """Returns public active confirmed fraud records."""
    query = db.query(ConfirmedFraudRecord).filter(
        ConfirmedFraudRecord.status.in_([ConfirmedFraudStatus.ACTIVE.value, ConfirmedFraudStatus.APPEALED.value])
    )
    if search:
        query = query.filter(ConfirmedFraudRecord.entity_name.ilike(f"%{search.strip()}%"))
    return query.order_by(ConfirmedFraudRecord.published_at.desc()).all()
