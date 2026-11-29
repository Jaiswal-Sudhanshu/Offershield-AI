import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session, selectinload
from app.core.database import get_db
from app.core.security import get_current_user_payload, require_role
from app.models.entities import ConsentRequest, User, Offer, CompensationRecord
from app.schemas.dtos import (
    ConsentCreateRequest, ConsentGrantRequest, ConsentRequestDTO, ConsentAccessDataDTO
)
from app.services.consent_service import (
    create_consent_request, grant_consent, reject_consent, revoke_consent, access_compensation_data
)

router = APIRouter(prefix="/consents", tags=["Compensation Privacy & Consent Vault"])

def serialize_consent(c: ConsentRequest) -> dict:
    return {
        "id": c.id,
        "candidate_id": c.candidate_id,
        "candidate_name": c.candidate.full_name if c.candidate else None,
        "candidate_email": c.candidate.email if c.candidate else None,
        "hr_id": c.hr_id,
        "hr_name": c.hr.full_name if c.hr else None,
        "hr_email": c.hr.email if c.hr else None,
        "hr_company": c.hr.company_name if c.hr else None,
        "offer_id": c.offer_id,
        "company_name": c.offer.company_name if c.offer else None,
        "job_title": c.offer.job_title if c.offer else None,
        "purpose": c.purpose,
        "requested_fields": json.loads(c.requested_fields or "[]"),
        "permitted_fields": json.loads(c.permitted_fields) if c.permitted_fields else None,
        "status": c.status,
        "valid_until": c.valid_until,
        "revoked_at": c.revoked_at,
        "created_at": c.created_at,
        "updated_at": c.updated_at
    }

@router.post("/requests", response_model=ConsentRequestDTO)
def request_consent(
    req: ConsentCreateRequest,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    hr_id = payload.get("sub")
    role = payload.get("role")

    if role not in ["hr", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only HR professionals and verified employers can request compensation access"
        )

    consent = create_consent_request(
        db=db,
        hr_id=hr_id,
        candidate_id=req.candidate_id,
        offer_id=req.offer_id,
        purpose=req.purpose,
        requested_fields=req.requested_fields
    )
    return serialize_consent(consent)

@router.get("/my-requests", response_model=List[ConsentRequestDTO])
def get_candidate_consent_requests(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    """
    Fetch candidate consent requests with eager loaded relationships to avoid N+1 queries.
    """
    candidate_id = payload.get("sub")
    requests = (
        db.query(ConsentRequest)
        .options(
            selectinload(ConsentRequest.candidate),
            selectinload(ConsentRequest.hr),
            selectinload(ConsentRequest.offer)
        )
        .filter(ConsentRequest.candidate_id == candidate_id)
        .order_by(ConsentRequest.created_at.desc())
        .all()
    )

    return [serialize_consent(r) for r in requests]

@router.get("/hr-requests", response_model=List[ConsentRequestDTO])
def get_hr_consent_requests(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    """
    Fetch HR consent requests with eager loaded relationships to avoid N+1 queries.
    """
    hr_id = payload.get("sub")
    requests = (
        db.query(ConsentRequest)
        .options(
            selectinload(ConsentRequest.candidate),
            selectinload(ConsentRequest.hr),
            selectinload(ConsentRequest.offer)
        )
        .filter(ConsentRequest.hr_id == hr_id)
        .order_by(ConsentRequest.created_at.desc())
        .all()
    )

    return [serialize_consent(r) for r in requests]

@router.post("/{id}/grant", response_model=ConsentRequestDTO)
def grant_consent_endpoint(
    id: str,
    req: ConsentGrantRequest,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    candidate_id = payload.get("sub")
    consent = grant_consent(
        db=db,
        consent_id=id,
        candidate_id=candidate_id,
        permitted_fields=req.permitted_fields,
        valid_days=req.valid_days
    )
    return serialize_consent(consent)

@router.post("/{id}/reject", response_model=ConsentRequestDTO)
def reject_consent_endpoint(
    id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    candidate_id = payload.get("sub")
    consent = reject_consent(db=db, consent_id=id, candidate_id=candidate_id)
    return serialize_consent(consent)

@router.post("/{id}/revoke", response_model=ConsentRequestDTO)
def revoke_consent_endpoint(
    id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    candidate_id = payload.get("sub")
    consent = revoke_consent(db=db, consent_id=id, candidate_id=candidate_id)
    return serialize_consent(consent)

@router.get("/{id}/compensation", response_model=ConsentAccessDataDTO)
def access_candidate_compensation(
    id: str,
    request: Request,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    hr_id = payload.get("sub")
    client_ip = request.client.host if request.client else None
    
    data = access_compensation_data(
        db=db,
        consent_id=id,
        hr_id=hr_id,
        ip_address=client_ip
    )
    return data
