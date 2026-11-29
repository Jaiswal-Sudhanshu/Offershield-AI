import json
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.entities import (
    ConsentRequest, ConsentAccessLog, ConsentStatus, Offer, CompensationRecord, User
)
from app.services.audit_service import record_audit_log

def create_consent_request(
    db: Session,
    hr_id: str,
    candidate_id: str,
    offer_id: str,
    purpose: str,
    requested_fields: List[str]
) -> ConsentRequest:
    # Verify candidate owns offer
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.candidate_id != candidate_id:
        raise HTTPException(status_code=400, detail="Offer does not belong to specified candidate")

    consent = ConsentRequest(
        candidate_id=candidate_id,
        hr_id=hr_id,
        offer_id=offer_id,
        purpose=purpose,
        requested_fields=json.dumps(requested_fields),
        status=ConsentStatus.PENDING.value
    )
    db.add(consent)
    db.commit()
    db.refresh(consent)

    record_audit_log(
        db=db,
        action="CONSENT_REQUESTED",
        resource_type="consent_request",
        resource_id=consent.id,
        details=f"HR {hr_id} requested compensation access for candidate {candidate_id}. Purpose: {purpose}",
        user_id=hr_id
    )
    return consent

def grant_consent(
    db: Session,
    consent_id: str,
    candidate_id: str,
    permitted_fields: List[str],
    valid_days: int = 14
) -> ConsentRequest:
    consent = db.query(ConsentRequest).filter(ConsentRequest.id == consent_id).first()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent request not found")
    if consent.candidate_id != candidate_id:
        raise HTTPException(status_code=403, detail="Forbidden: You do not own this consent request")

    if not permitted_fields:
        raise HTTPException(status_code=400, detail="Permitted fields list cannot be empty")

    if consent.status == ConsentStatus.REVOKED.value:
        raise HTTPException(status_code=400, detail="Cannot grant an already revoked consent request")

    consent.permitted_fields = json.dumps(permitted_fields)
    consent.status = ConsentStatus.GRANTED.value
    consent.valid_until = datetime.now(timezone.utc) + timedelta(days=valid_days)
    consent.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(consent)

    record_audit_log(
        db=db,
        action="CONSENT_GRANTED",
        resource_type="consent_request",
        resource_id=consent.id,
        details=f"Candidate {candidate_id} granted access to fields {permitted_fields} for {valid_days} days.",
        user_id=candidate_id
    )
    return consent

def reject_consent(
    db: Session,
    consent_id: str,
    candidate_id: str
) -> ConsentRequest:
    consent = db.query(ConsentRequest).filter(ConsentRequest.id == consent_id).first()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent request not found")
    if consent.candidate_id != candidate_id:
        raise HTTPException(status_code=403, detail="Forbidden: You do not own this consent request")

    consent.status = ConsentStatus.REJECTED.value
    consent.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(consent)

    record_audit_log(
        db=db,
        action="CONSENT_REJECTED",
        resource_type="consent_request",
        resource_id=consent.id,
        details=f"Candidate {candidate_id} rejected consent request {consent.id}.",
        user_id=candidate_id
    )
    return consent

def revoke_consent(
    db: Session,
    consent_id: str,
    candidate_id: str
) -> ConsentRequest:
    consent = db.query(ConsentRequest).filter(ConsentRequest.id == consent_id).first()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent request not found")
    if consent.candidate_id != candidate_id:
        raise HTTPException(status_code=403, detail="Forbidden: You do not own this consent request")

    if consent.status == ConsentStatus.REVOKED.value:
        return consent

    consent.status = ConsentStatus.REVOKED.value
    consent.revoked_at = datetime.now(timezone.utc)
    consent.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(consent)

    record_audit_log(
        db=db,
        action="CONSENT_REVOKED",
        resource_type="consent_request",
        resource_id=consent.id,
        details=f"Candidate {candidate_id} immediately REVOKED access for consent {consent.id}.",
        user_id=candidate_id
    )
    return consent

def access_compensation_data(
    db: Session,
    consent_id: str,
    hr_id: str,
    ip_address: Optional[str] = None
) -> Dict[str, Any]:
    """
    Enforces strict access control:
    - Verifies HR identity.
    - Verifies active granted status.
    - Checks expiration and revocation.
    - Returns masked dataset containing ONLY permitted fields.
    - Audits access in database.
    """
    consent = db.query(ConsentRequest).filter(ConsentRequest.id == consent_id).first()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent authorization record not found")

    if consent.hr_id != hr_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not the authorized HR recipient for this consent")

    # Invariant: Must be active GRANTED
    if consent.status == ConsentStatus.REVOKED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Candidate has explicitly revoked access to this compensation record."
        )

    if consent.status == ConsentStatus.REJECTED.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Consent request was rejected by candidate."
        )

    if consent.status == ConsentStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Pending: Candidate has not yet approved this consent request."
        )

    # Check expiration
    if consent.valid_until and datetime.now(timezone.utc) > consent.valid_until.replace(tzinfo=timezone.utc):
        consent.status = ConsentStatus.EXPIRED.value
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Consent authorization period has expired."
        )

    # Fetch compensation record
    comp = db.query(CompensationRecord).filter(CompensationRecord.offer_id == consent.offer_id).first()
    offer = db.query(Offer).filter(Offer.id == consent.offer_id).first()

    permitted: List[str] = json.loads(consent.permitted_fields or "[]")
    result: Dict[str, Any] = {}

    if "ctc" in permitted:
        result["ctc"] = comp.ctc if comp else None
        result["currency"] = comp.currency if comp else "INR"
    if "fixed_comp" in permitted:
        result["fixed_comp"] = comp.fixed_comp if comp else None
    if "variable_comp" in permitted:
        result["variable_comp"] = comp.variable_comp if comp else None
    if "joining_date" in permitted and offer:
        result["joining_date"] = offer.joining_date
    if "offer_date" in permitted and offer:
        result["offer_date"] = offer.offer_date
    if "company_name" in permitted and offer:
        result["company_name"] = offer.company_name
    if "job_title" in permitted and offer:
        result["job_title"] = offer.job_title

    # Log access in database
    log = ConsentAccessLog(
        consent_id=consent.id,
        hr_id=hr_id,
        accessed_fields=json.dumps(list(result.keys())),
        ip_address=ip_address
    )
    db.add(log)
    db.commit()

    record_audit_log(
        db=db,
        action="COMPENSATION_DATA_ACCESSED",
        resource_type="compensation_record",
        resource_id=comp.id if comp else consent.offer_id,
        details=f"HR {hr_id} accessed fields {list(result.keys())} under consent {consent.id}.",
        user_id=hr_id,
        ip_address=ip_address
    )

    return {
        "status": "AUTHORIZED",
        "purpose": consent.purpose,
        "permitted_fields": permitted,
        "valid_until": consent.valid_until,
        "compensation_data": result
    }
