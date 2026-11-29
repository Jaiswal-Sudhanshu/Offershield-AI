from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload
from app.core.database import get_db
from app.core.security import require_role
from app.models.entities import (
    User, Offer, OfferDocument, VerificationReport, VerificationFinding,
    FraudReport, ConfirmedFraudRecord, AuditLog, OfferStatus, FraudReportStatus
)
from app.schemas.dtos import AdminStatsDTO, AuditLogDTO, OfferDetailDTO

router = APIRouter(prefix="/admin", tags=["Platform Administration"])

@router.get("/stats", response_model=AdminStatsDTO)
def get_admin_stats(
    db: Session = Depends(get_db),
    payload: dict = Depends(require_role(["admin"]))
):
    total_users = db.query(User).count()
    total_candidates = db.query(User).filter(User.role == "candidate").count()
    total_hr = db.query(User).filter(User.role == "hr").count()
    total_offers = db.query(Offer).count()
    total_documents = db.query(OfferDocument).count()
    
    suspicious_docs = db.query(VerificationReport).filter(
        VerificationReport.overall_status.in_([OfferStatus.SUSPICIOUS.value, OfferStatus.MANUAL_REVIEW_REQUIRED.value])
    ).count()

    exact_duplicates = db.query(VerificationReport).filter(
        VerificationReport.exact_duplicate_detected == True
    ).count()

    pending_investigations = db.query(FraudReport).filter(
        FraudReport.status.in_([
            FraudReportStatus.SUBMITTED.value,
            FraudReportStatus.UNDER_REVIEW.value,
            FraudReportStatus.DECISION_PENDING.value
        ])
    ).count()

    confirmed_cases = db.query(ConfirmedFraudRecord).count()
    total_audits = db.query(AuditLog).count()

    return {
        "total_users": total_users,
        "total_candidates": total_candidates,
        "total_hr": total_hr,
        "total_offers": total_offers,
        "total_documents": total_documents,
        "suspicious_documents": suspicious_docs,
        "exact_duplicates": exact_duplicates,
        "pending_investigations": pending_investigations,
        "confirmed_fraud_cases": confirmed_cases,
        "total_audit_events": total_audits
    }

@router.get("/audit-logs", response_model=List[AuditLogDTO])
def get_audit_logs(
    limit: int = 100,
    db: Session = Depends(get_db),
    payload: dict = Depends(require_role(["admin"]))
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return logs

@router.get("/suspicious-offers", response_model=List[OfferDetailDTO])
def get_suspicious_offers(
    db: Session = Depends(get_db),
    payload: dict = Depends(require_role(["admin"]))
):
    """
    Retrieve offers flagged as suspicious or requiring manual review, using eager-loading.
    """
    reports = db.query(VerificationReport.offer_id).filter(
        VerificationReport.overall_status.in_([OfferStatus.SUSPICIOUS.value, OfferStatus.MANUAL_REVIEW_REQUIRED.value])
    ).all()
    offer_ids = [r[0] for r in reports]
    offers = (
        db.query(Offer)
        .options(
            selectinload(Offer.documents),
            selectinload(Offer.compensation),
            selectinload(Offer.verification_report).selectinload(VerificationReport.findings)
        )
        .filter(Offer.id.in_(offer_ids))
        .all()
    )
    return offers
