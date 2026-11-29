from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user_payload, require_role
from app.models.entities import Company, CompanyVerificationStatus
from pydantic import BaseModel, ConfigDict

router = APIRouter(prefix="/companies", tags=["Companies & Employers"])

class CompanyCreateRequest(BaseModel):
    name: str
    domain: str
    verification_status: Optional[str] = "VERIFIED"
    official_recruiter_domain: Optional[str] = None

class CompanyDTO(BaseModel):
    id: str
    name: str
    domain: str
    verification_status: str
    official_recruiter_domain: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

@router.get("", response_model=List[CompanyDTO])
def list_companies(
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Company)
    if search:
        query = query.filter(Company.name.ilike(f"%{search.strip()}%"))
    return query.all()

@router.post("", response_model=CompanyDTO)
def add_or_verify_company(
    req: CompanyCreateRequest,
    db: Session = Depends(get_db),
    payload: dict = Depends(require_role(["admin"]))
):
    existing = db.query(Company).filter(Company.domain == req.domain.lower()).first()
    if existing:
        existing.name = req.name
        existing.verification_status = req.verification_status or existing.verification_status
        existing.official_recruiter_domain = req.official_recruiter_domain or existing.official_recruiter_domain
        db.commit()
        db.refresh(existing)
        return existing

    company = Company(
        name=req.name,
        domain=req.domain.lower(),
        verification_status=req.verification_status or CompanyVerificationStatus.VERIFIED.value,
        official_recruiter_domain=req.official_recruiter_domain or req.domain.lower(),
        is_known_recruiter_domain=True
    )
    db.add(company)
    db.commit()
    db.refresh(company)
    return company
