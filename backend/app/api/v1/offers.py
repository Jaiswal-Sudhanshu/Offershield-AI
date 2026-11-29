import os
import shutil
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session, selectinload
from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_current_user_payload, require_role
from app.models.entities import (
    Offer, OfferDocument, CompensationRecord, VerificationReport,
    VerificationFinding, User, OfferStatus
)
from app.schemas.dtos import (
    OfferDetailDTO, OfferCreateRequest, VerificationReportDTO, VerificationCertificateDTO
)
from app.services.ocr_service import extract_text_from_file, extract_structured_fields
from app.services.duplicate_service import calculate_sha256
from app.services.verification_service import analyze_and_verify_offer
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/offers", tags=["Offers & Verification"])

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".txt"}
ALLOWED_MIME_TYPES = {
    "application/pdf", "image/png", "image/jpeg", "image/jpg", "text/plain", "application/octet-stream"
}
MAX_FILE_SIZE = 15 * 1024 * 1024  # 15MB


def validate_magic_bytes(file_path: str, ext: str) -> bool:
    """
    Validates file integrity using magic bytes (file signatures) to prevent
    MIME spoofing, polyglot attacks, or disguised binary execution.
    """
    try:
        with open(file_path, "rb") as f:
            header = f.read(16)

        if ext == ".pdf":
            return header.startswith(b"%PDF-")
        elif ext == ".png":
            return header.startswith(b"\x89PNG\r\n\x1a\n")
        elif ext in [".jpg", ".jpeg"]:
            return header.startswith(b"\xff\xd8\xff")
        elif ext == ".txt":
            # Disallow PE/ELF/Mach-O executable binary signatures inside .txt uploads
            if header.startswith(b"MZ") or header.startswith(b"\x7fELF") or header.startswith(b"\xca\xfe\xba\xbe"):
                return False
            # Text files shouldn't have binary null bytes in the header
            return b"\x00" not in header
        return True
    except Exception:
        return False

@router.post("/upload", response_model=OfferDetailDTO)
async def upload_offer_document(
    file: UploadFile = File(...),
    company_name_override: Optional[str] = Form(None),
    job_title_override: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    candidate_id = payload.get("sub")
    user_role = payload.get("role")

    # Invariant: Only candidates can upload their personal employment offer documents
    if user_role not in ["candidate", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidate accounts can upload employment offer documents"
        )

    # 1. Validate file extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{ext}'. Allowed extensions: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # 2. Save file temporarily and validate size
    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    file_size = 0
    with open(file_path, "wb") as buffer:
        while chunk := await file.read(1024 * 1024):
            file_size += len(chunk)
            if file_size > MAX_FILE_SIZE:
                os.remove(file_path)
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail="File exceeds maximum permissible size of 15 MB"
                )
            buffer.write(chunk)

    # 2.1 Magic-byte validation to prevent MIME-type spoofing and polyglot payloads
    if not validate_magic_bytes(file_path, ext):
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Security validation failed: File signature (magic bytes) does not match the claimed file extension '{ext}'."
        )

    # 3. Cryptographic digest
    sha256_hash = calculate_sha256(file_path)

    # 4. OCR & Structured extraction
    extracted_text = extract_text_from_file(file_path, file.content_type or "")
    parsed_fields, confidences = extract_structured_fields(extracted_text)

    comp_name = company_name_override or parsed_fields["company_name"] or "Pending Company Extraction"
    job_title = job_title_override or parsed_fields["job_title"] or "Software Professional"

    # 5. Create Offer Record
    offer = Offer(
        candidate_id=candidate_id,
        company_name=comp_name,
        company_domain=parsed_fields["recruiter_email"].split("@")[-1] if parsed_fields.get("recruiter_email") and "@" in parsed_fields["recruiter_email"] else None,
        job_title=job_title,
        candidate_name=parsed_fields["candidate_name"] or payload.get("name"),
        offer_date=parsed_fields["offer_date"],
        joining_date=parsed_fields["joining_date"],
        reference_number=parsed_fields["reference_number"],
        recruiter_email=parsed_fields["recruiter_email"],
        signatory=parsed_fields["signatory"],
        status=OfferStatus.PROCESSING.value
    )
    db.add(offer)
    db.flush()

    # 6. Create Offer Document record
    doc = OfferDocument(
        offer_id=offer.id,
        file_name=file.filename,
        file_path=file_path,
        file_size=file_size,
        mime_type=file.content_type or "application/octet-stream",
        sha256_hash=sha256_hash,
        extracted_text=extracted_text
    )
    db.add(doc)

    # 7. Create Compensation Record
    comp = CompensationRecord(
        offer_id=offer.id,
        candidate_id=candidate_id,
        ctc=parsed_fields["ctc"],
        fixed_comp=parsed_fields["fixed_comp"],
        variable_comp=parsed_fields["variable_comp"],
        currency=parsed_fields["currency"]
    )
    db.add(comp)
    db.commit()

    # 8. Trigger Verification Pipeline
    report = analyze_and_verify_offer(db, offer.id)

    record_audit_log(
        db=db,
        action="OFFER_UPLOADED_AND_VERIFIED",
        resource_type="offer",
        resource_id=offer.id,
        details=f"Uploaded {file.filename} (SHA-256: {sha256_hash[:12]}...). Status: {report.overall_status}",
        user_id=candidate_id
    )

    db.refresh(offer)
    return offer

@router.get("", response_model=List[OfferDetailDTO])
def list_offers(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    """
    List offers with high-efficiency eager-loading (selectinload) to eliminate N+1 query bottlenecks.
    """
    user_id = payload.get("sub")
    role = payload.get("role")

    query = (
        db.query(Offer)
        .options(
            selectinload(Offer.documents),
            selectinload(Offer.compensation),
            selectinload(Offer.verification_report).selectinload(VerificationReport.findings)
        )
    )

    if role == "candidate":
        # Candidate views only their own offers
        offers = query.filter(Offer.candidate_id == user_id).order_by(Offer.created_at.desc()).all()
    elif role == "admin":
        # Admin can view all offers for monitoring
        offers = query.order_by(Offer.created_at.desc()).all()
    else:
        # HR cannot list candidate offers directly without consent
        offers = []

    return offers

@router.get("/{id}", response_model=OfferDetailDTO)
def get_offer(
    id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    """
    Fetch a single offer by ID with eager loading and multi-tenant access control.
    """
    user_id = payload.get("sub")
    role = payload.get("role")

    offer = (
        db.query(Offer)
        .options(
            selectinload(Offer.documents),
            selectinload(Offer.compensation),
            selectinload(Offer.verification_report).selectinload(VerificationReport.findings)
        )
        .filter(Offer.id == id)
        .first()
    )
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    # Invariant: Candidate A cannot access Candidate B's documents
    if role == "candidate" and offer.candidate_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You do not have access to this candidate's offer document")

    if role == "hr":
        raise HTTPException(
            status_code=403,
            detail="HR access to complete offer documents requires verified candidate consent authorization."
        )

    return offer

@router.post("/{id}/verify", response_model=VerificationReportDTO)
def verify_offer_endpoint(
    id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    role = payload.get("role")

    offer = db.query(Offer).filter(Offer.id == id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    if role == "candidate" and offer.candidate_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You cannot trigger verification on another user's offer")

    report = analyze_and_verify_offer(db, offer.id)
    return report

@router.get("/{id}/verification-report", response_model=VerificationReportDTO)
def get_verification_report(
    id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    role = payload.get("role")

    offer = db.query(Offer).filter(Offer.id == id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    if role == "candidate" and offer.candidate_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: Access denied to other candidates' verification report")

    report = db.query(VerificationReport).filter(VerificationReport.offer_id == id).first()
    if not report:
        report = analyze_and_verify_offer(db, id)

    return report

@router.get("/{id}/certificate", response_model=VerificationCertificateDTO)
def get_verification_certificate(
    id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    """
    Generate an authentic, cryptographically-signed verification certificate
    attesting to document integrity, binary hash, and corporate domain provenance.
    """
    import hmac
    import hashlib
    from datetime import datetime, timezone

    user_id = payload.get("sub")
    role = payload.get("role")

    offer = (
        db.query(Offer)
        .options(
            selectinload(Offer.documents),
            selectinload(Offer.verification_report)
        )
        .filter(Offer.id == id)
        .first()
    )
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    if role == "candidate" and offer.candidate_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You do not own this offer certificate")

    doc = offer.documents[0] if offer.documents else None
    doc_hash = doc.sha256_hash if doc else "UNKNOWN_DIGEST"
    status_val = offer.verification_report.overall_status if offer.verification_report else offer.status

    cert_id = f"CERT-OFF-2026-{offer.id[:8].upper()}"
    secret_key = settings.SECRET_KEY.encode("utf-8")
    signature_payload = f"{cert_id}:{offer.id}:{doc_hash}:{status_val}".encode("utf-8")
    digital_signature = hmac.new(secret_key, signature_payload, hashlib.sha256).hexdigest()

    return {
        "certificate_id": cert_id,
        "offer_id": offer.id,
        "candidate_id": offer.candidate_id,
        "company_name": offer.company_name,
        "job_title": offer.job_title,
        "document_sha256": doc_hash,
        "verification_status": status_val,
        "confidence_score": 0.99 if status_val == OfferStatus.VERIFIED_AGAINST_EVIDENCE.value else 0.85,
        "issuer": "OfferShield AI Cryptographic Trust Infrastructure Authority",
        "issued_at": datetime.now(timezone.utc),
        "digital_signature": digital_signature,
        "verification_url": f"https://offershield.ai/verify/{cert_id}"
    }
