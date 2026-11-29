from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict

# --- Auth Schemas ---

class UserRegisterRequest(BaseModel):
    email: str = Field(..., min_length=5)
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=2)
    role: str = Field("candidate", pattern="^(candidate|hr|admin)$")
    company_name: Optional[str] = None

class UserLoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    company_name: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    bio: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    company_name: Optional[str] = Field(None, max_length=120)
    phone: Optional[str] = Field(None, max_length=30)
    location: Optional[str] = Field(None, max_length=100)
    bio: Optional[str] = Field(None, max_length=500)

class PlatformServiceDetail(BaseModel):
    id: str
    name: str
    status: str # OPERATIONAL, DEGRADED, MAINTENANCE
    version: str
    protocol: str
    encryption: str
    sla: str
    uptime: str
    description: str

class PlatformServicesResponse(BaseModel):
    system_status: str
    overall_health: str
    timestamp: datetime
    services: List[PlatformServiceDetail]

# --- Offer & Document Schemas ---

class OfferCreateRequest(BaseModel):
    company_name: str = Field(..., min_length=2, max_length=120)
    job_title: str = Field(..., min_length=2, max_length=120)
    candidate_name: Optional[str] = Field(None, max_length=120)
    offer_date: Optional[str] = None
    joining_date: Optional[str] = None
    reference_number: Optional[str] = Field(None, max_length=64)
    recruiter_email: Optional[str] = Field(None, max_length=120)

class VerificationFindingDTO(BaseModel):
    id: str
    finding_type: str
    severity: str
    evidence: str
    explanation: str
    detection_method: str
    confidence: float
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class VerificationReportDTO(BaseModel):
    id: str
    overall_status: str
    summary: Optional[str] = None
    exact_duplicate_detected: bool
    duplicate_matched_offer_id: Optional[str] = None
    similarity_score: float
    similarity_matched_offer_id: Optional[str] = None
    company_verified: bool
    created_at: datetime
    findings: List[VerificationFindingDTO] = []

    model_config = ConfigDict(from_attributes=True)

class CompensationRecordDTO(BaseModel):
    id: str
    offer_id: str
    ctc: float
    fixed_comp: float
    variable_comp: float
    currency: str
    is_verified: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class OfferDocumentDTO(BaseModel):
    id: str
    file_name: str
    file_size: int
    mime_type: str
    sha256_hash: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class OfferDetailDTO(BaseModel):
    id: str
    candidate_id: str
    company_name: str
    company_domain: Optional[str] = None
    job_title: str
    candidate_name: Optional[str] = None
    offer_date: Optional[str] = None
    joining_date: Optional[str] = None
    reference_number: Optional[str] = None
    recruiter_email: Optional[str] = None
    signatory: Optional[str] = None
    status: str
    created_at: datetime
    documents: List[OfferDocumentDTO] = []
    compensation: Optional[CompensationRecordDTO] = None
    verification_report: Optional[VerificationReportDTO] = None

    model_config = ConfigDict(from_attributes=True)

# --- Consent Schemas ---

class ConsentCreateRequest(BaseModel):
    candidate_id: str
    offer_id: str
    purpose: str = Field(..., min_length=3)
    requested_fields: List[str] = Field(default=["ctc", "fixed_comp", "variable_comp", "joining_date"])

class ConsentGrantRequest(BaseModel):
    permitted_fields: List[str] = Field(..., min_length=1)
    valid_days: int = Field(default=14, ge=1, le=90)

class ConsentRequestDTO(BaseModel):
    id: str
    candidate_id: str
    candidate_name: Optional[str] = None
    candidate_email: Optional[str] = None
    hr_id: str
    hr_name: Optional[str] = None
    hr_email: Optional[str] = None
    hr_company: Optional[str] = None
    offer_id: str
    company_name: Optional[str] = None
    job_title: Optional[str] = None
    purpose: str
    requested_fields: List[str]
    permitted_fields: Optional[List[str]] = None
    status: str
    valid_until: Optional[datetime] = None
    revoked_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ConsentAccessDataDTO(BaseModel):
    status: str
    purpose: str
    permitted_fields: List[str]
    valid_until: Optional[datetime]
    compensation_data: Dict[str, Any]

# --- Fraud Schemas ---

class FraudReportCreateRequest(BaseModel):
    reported_company: str = Field(..., min_length=2, max_length=120)
    reported_recruiter_email: Optional[str] = Field(None, max_length=120)
    incident_description: str = Field(..., min_length=10, max_length=5000)
    evidence_text: Optional[str] = Field(None, max_length=5000)

class InvestigationDecisionRequest(BaseModel):
    decision: str = Field(..., pattern="^(CONFIRMED|NOT_SUBSTANTIATED)$")
    rationale: str = Field(..., min_length=5, max_length=2000)
    fraud_type: Optional[str] = Field("Fake Offer Letter / Recruiter Impersonation", max_length=150)
    public_summary: Optional[str] = Field(None, max_length=2000)
    evidence_summary: Optional[str] = Field(None, max_length=2000)

class AppealCreateRequest(BaseModel):
    confirmed_record_id: str
    appellant_name: str = Field(..., min_length=2, max_length=120)
    appellant_email: str = Field(..., min_length=5, max_length=120)
    appeal_grounds: str = Field(..., min_length=10, max_length=5000)

class FraudEvidenceDTO(BaseModel):
    id: str
    file_name: str
    file_type: str
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)

class InvestigationDecisionDTO(BaseModel):
    id: str
    admin_id: str
    decision: str
    rationale: str
    decision_date: datetime

    model_config = ConfigDict(from_attributes=True)

class ConfirmedFraudRecordDTO(BaseModel):
    id: str
    case_number: str
    entity_name: str
    fraud_type: str
    public_summary: str
    evidence_summary: str
    status: str
    published_at: datetime

    model_config = ConfigDict(from_attributes=True)

class FraudReportDTO(BaseModel):
    id: str
    reporter_id: str
    reporter_name: Optional[str] = None
    reported_company: str
    reported_recruiter_email: Optional[str] = None
    incident_description: str
    evidence_text: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    evidence_files: List[FraudEvidenceDTO] = []
    decision: Optional[InvestigationDecisionDTO] = None
    confirmed_record: Optional[ConfirmedFraudRecordDTO] = None

    model_config = ConfigDict(from_attributes=True)

# --- Admin & Audit Schemas ---

class AuditLogDTO(BaseModel):
    id: str
    user_id: Optional[str] = None
    action: str
    resource_type: str
    resource_id: str
    details: str
    ip_address: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AdminStatsDTO(BaseModel):
    total_users: int
    total_candidates: int
    total_hr: int
    total_offers: int
    total_documents: int
    suspicious_documents: int
    exact_duplicates: int
    pending_investigations: int
    confirmed_fraud_cases: int
    total_audit_events: int

# --- Notification Schemas ---

class NotificationDTO(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    type: str = "INFO"
    category: str = "GENERAL"
    is_read: bool = False
    link: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class NotificationCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    message: str = Field(..., min_length=5, max_length=1000)
    type: str = Field("INFO", pattern="^(INFO|SUCCESS|WARNING|CRITICAL)$")
    category: str = Field("GENERAL", pattern="^(GENERAL|VERIFICATION|CONSENT|FRAUD|SECURITY)$")
    link: Optional[str] = None

# --- Verification Certificate Schemas ---

class VerificationCertificateDTO(BaseModel):
    certificate_id: str
    offer_id: str
    candidate_id: str
    company_name: str
    job_title: str
    document_sha256: str
    verification_status: str
    confidence_score: float
    issuer: str
    issued_at: datetime
    digital_signature: str
    verification_url: str

    model_config = ConfigDict(from_attributes=True)
