import os
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_current_user_payload, require_role
from app.models.entities import (
    FraudReport, FraudEvidence, InvestigationDecision, ConfirmedFraudRecord, Appeal, User
)
from app.schemas.dtos import (
    FraudReportCreateRequest, FraudReportDTO, InvestigationDecisionRequest,
    InvestigationDecisionDTO, ConfirmedFraudRecordDTO, AppealCreateRequest
)
from app.services.fraud_service import (
    submit_fraud_report, add_fraud_evidence, record_investigation_decision,
    submit_appeal, review_appeal, get_confirmed_fraud_registry
)

router = APIRouter(prefix="/fraud", tags=["Fraud Governance & Registry"])

def serialize_fraud_report(r: FraudReport) -> dict:
    return {
        "id": r.id,
        "reporter_id": r.reporter_id,
        "reporter_name": r.reporter.full_name if r.reporter else None,
        "reported_company": r.reported_company,
        "reported_recruiter_email": r.reported_recruiter_email,
        "incident_description": r.incident_description,
        "evidence_text": r.evidence_text,
        "status": r.status,
        "created_at": r.created_at,
        "updated_at": r.updated_at,
        "evidence_files": [
            {
                "id": ev.id,
                "file_name": ev.file_name,
                "file_type": ev.file_type,
                "uploaded_at": ev.uploaded_at
            }
            for ev in r.evidence_files
        ],
        "decision": {
            "id": r.decision.id,
            "admin_id": r.decision.admin_id,
            "decision": r.decision.decision,
            "rationale": r.decision.rationale,
            "decision_date": r.decision.decision_date
        } if r.decision else None,
        "confirmed_record": {
            "id": r.confirmed_record.id,
            "case_number": r.confirmed_record.case_number,
            "entity_name": r.confirmed_record.entity_name,
            "fraud_type": r.confirmed_record.fraud_type,
            "public_summary": r.confirmed_record.public_summary,
            "evidence_summary": r.confirmed_record.evidence_summary,
            "status": r.confirmed_record.status,
            "published_at": r.confirmed_record.published_at
        } if r.confirmed_record else None
    }

@router.post("/reports", response_model=FraudReportDTO)
def create_report(
    req: FraudReportCreateRequest,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    report = submit_fraud_report(
        db=db,
        reporter_id=user_id,
        reported_company=req.reported_company,
        incident_description=req.incident_description,
        reported_recruiter_email=req.reported_recruiter_email,
        evidence_text=req.evidence_text
    )
    return serialize_fraud_report(report)

@router.get("/reports", response_model=List[FraudReportDTO])
def list_reports(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    role = payload.get("role")

    if role == "admin":
        # Admin can view all reports for investigation
        reports = db.query(FraudReport).order_by(FraudReport.created_at.desc()).all()
    else:
        # Candidate and HR see only their own submitted reports
        reports = db.query(FraudReport).filter(FraudReport.reporter_id == user_id).order_by(FraudReport.created_at.desc()).all()

    return [serialize_fraud_report(r) for r in reports]

@router.get("/reports/{id}", response_model=FraudReportDTO)
def get_report(
    id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    role = payload.get("role")

    report = db.query(FraudReport).filter(FraudReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Fraud report not found")

    if role != "admin" and report.reporter_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You do not have access to this fraud report")

    return serialize_fraud_report(report)

@router.post("/reports/{id}/evidence")
async def upload_evidence_file(
    id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    unique_name = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(settings.EVIDENCE_DIR, unique_name)

    with open(file_path, "wb") as buffer:
        while chunk := await file.read(1024 * 1024):
            buffer.write(chunk)

    ev = add_fraud_evidence(
        db=db,
        report_id=id,
        file_name=file.filename,
        file_path=file_path,
        file_type=file.content_type or "application/octet-stream",
        user_id=user_id
    )
    return {"id": ev.id, "file_name": ev.file_name, "uploaded_at": ev.uploaded_at}

@router.post("/investigations/{id}/decision")
def make_investigation_decision(
    id: str,
    req: InvestigationDecisionRequest,
    db: Session = Depends(get_db),
    payload: dict = Depends(require_role(["admin"]))
):
    admin_id = payload.get("sub")
    decision, confirmed = record_investigation_decision(
        db=db,
        admin_id=admin_id,
        report_id=id,
        decision_outcome=req.decision,
        rationale=req.rationale,
        fraud_type=req.fraud_type,
        public_summary=req.public_summary,
        evidence_summary=req.evidence_summary
    )
    return {
        "status": "DECISION_RECORDED",
        "decision": req.decision,
        "case_number": confirmed.case_number if confirmed else None,
        "published_to_registry": bool(confirmed)
    }

@router.get("/registry", response_model=List[ConfirmedFraudRecordDTO])
def public_confirmed_registry(
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Public View: Returns confirmed, substantiated fraud records.
    Crucial Domain Distinction: Unverified allegations are NEVER returned here.
    """
    records = get_confirmed_fraud_registry(db, search=search)
    return records

@router.post("/appeals")
def submit_fraud_appeal(
    req: AppealCreateRequest,
    db: Session = Depends(get_db)
):
    appeal = submit_appeal(
        db=db,
        confirmed_record_id=req.confirmed_record_id,
        appellant_name=req.appellant_name,
        appellant_email=req.appellant_email,
        appeal_grounds=req.appeal_grounds
    )
    return {
        "id": appeal.id,
        "status": appeal.status,
        "message": "Appeal successfully submitted for administrative review."
    }

@router.post("/appeals/{id}/review")
def review_appeal_endpoint(
    id: str,
    decision: str,  # UPHELD or OVERTURNED
    admin_notes: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(require_role(["admin"]))
):
    admin_id = payload.get("sub")
    appeal = review_appeal(
        db=db,
        appeal_id=id,
        admin_id=admin_id,
        decision=decision,
        admin_notes=admin_notes
    )
    return {
        "id": appeal.id,
        "status": appeal.status,
        "reviewed_at": appeal.reviewed_at
    }
