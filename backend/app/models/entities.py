import uuid
from datetime import datetime, timezone
import enum
from sqlalchemy import (
    Column, String, Boolean, DateTime, Float, Integer, ForeignKey, Text, Enum as SQLEnum
)
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class UserRole(str, enum.Enum):
    CANDIDATE = "candidate"
    HR = "hr"
    ADMIN = "admin"

class CompanyVerificationStatus(str, enum.Enum):
    VERIFIED = "VERIFIED"
    UNVERIFIED = "UNVERIFIED"
    SUSPICIOUS = "SUSPICIOUS"
    FLAGGED = "FLAGGED"

class OfferStatus(str, enum.Enum):
    PROCESSING = "PROCESSING"
    VERIFIED_AGAINST_EVIDENCE = "VERIFIED_AGAINST_EVIDENCE"
    SUSPICIOUS = "SUSPICIOUS"
    MANUAL_REVIEW_REQUIRED = "MANUAL_REVIEW_REQUIRED"
    UNABLE_TO_VERIFY = "UNABLE_TO_VERIFY"

class FindingSeverity(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class ConsentStatus(str, enum.Enum):
    PENDING = "PENDING"
    GRANTED = "GRANTED"
    REJECTED = "REJECTED"
    REVOKED = "REVOKED"
    EXPIRED = "EXPIRED"

class FraudReportStatus(str, enum.Enum):
    SUBMITTED = "SUBMITTED"
    UNDER_REVIEW = "UNDER_REVIEW"
    EVIDENCE_REQUESTED = "EVIDENCE_REQUESTED"
    DECISION_PENDING = "DECISION_PENDING"
    CONFIRMED = "CONFIRMED"
    NOT_SUBSTANTIATED = "NOT_SUBSTANTIATED"

class InvestigationOutcome(str, enum.Enum):
    CONFIRMED = "CONFIRMED"
    NOT_SUBSTANTIATED = "NOT_SUBSTANTIATED"

class ConfirmedFraudStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    APPEALED = "APPEALED"
    OVERTURNED = "OVERTURNED"

class AppealStatus(str, enum.Enum):
    APPEAL_SUBMITTED = "APPEAL_SUBMITTED"
    REVIEWED = "REVIEWED"
    UPHELD = "UPHELD"
    OVERTURNED = "OVERTURNED"

# --- Models ---

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, nullable=False, default=UserRole.CANDIDATE.value)
    company_name = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    location = Column(String, nullable=True)
    bio = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationships
    offers = relationship("Offer", back_populates="candidate", cascade="all, delete-orphan")
    consent_requests_as_candidate = relationship("ConsentRequest", foreign_keys="ConsentRequest.candidate_id", back_populates="candidate")
    consent_requests_as_hr = relationship("ConsentRequest", foreign_keys="ConsentRequest.hr_id", back_populates="hr")
    fraud_reports = relationship("FraudReport", back_populates="reporter")

class Company(Base):
    __tablename__ = "companies"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, index=True, nullable=False)
    domain = Column(String, unique=True, index=True, nullable=False)
    verification_status = Column(String, default=CompanyVerificationStatus.UNVERIFIED.value)
    is_known_recruiter_domain = Column(Boolean, default=False)
    official_recruiter_domain = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Offer(Base):
    __tablename__ = "offers"

    id = Column(String, primary_key=True, default=generate_uuid)
    candidate_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    company_name = Column(String, nullable=False, index=True)
    company_domain = Column(String, nullable=True, index=True)
    job_title = Column(String, nullable=False)
    candidate_name = Column(String, nullable=True)
    offer_date = Column(String, nullable=True)
    joining_date = Column(String, nullable=True)
    reference_number = Column(String, nullable=True, index=True)
    recruiter_email = Column(String, nullable=True, index=True)
    signatory = Column(String, nullable=True)
    status = Column(String, default=OfferStatus.PROCESSING.value, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    # Relationships
    candidate = relationship("User", back_populates="offers")
    documents = relationship("OfferDocument", back_populates="offer", cascade="all, delete-orphan")
    compensation = relationship("CompensationRecord", back_populates="offer", uselist=False, cascade="all, delete-orphan")
    verification_report = relationship("VerificationReport", back_populates="offer", uselist=False, cascade="all, delete-orphan")
    consent_requests = relationship("ConsentRequest", back_populates="offer")

class OfferDocument(Base):
    __tablename__ = "offer_documents"

    id = Column(String, primary_key=True, default=generate_uuid)
    offer_id = Column(String, ForeignKey("offers.id"), nullable=False, index=True)
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False)
    mime_type = Column(String, nullable=False)
    sha256_hash = Column(String, index=True, nullable=False)
    extracted_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    offer = relationship("Offer", back_populates="documents")

class CompensationRecord(Base):
    __tablename__ = "compensation_records"

    id = Column(String, primary_key=True, default=generate_uuid)
    offer_id = Column(String, ForeignKey("offers.id"), nullable=False, unique=True, index=True)
    candidate_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    ctc = Column(Float, nullable=False, default=0.0)
    fixed_comp = Column(Float, nullable=False, default=0.0)
    variable_comp = Column(Float, nullable=False, default=0.0)
    currency = Column(String, default="INR")
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    offer = relationship("Offer", back_populates="compensation")

class VerificationReport(Base):
    __tablename__ = "verification_reports"

    id = Column(String, primary_key=True, default=generate_uuid)
    offer_id = Column(String, ForeignKey("offers.id"), nullable=False, unique=True, index=True)
    overall_status = Column(String, default=OfferStatus.PROCESSING.value)
    summary = Column(Text, nullable=True)
    exact_duplicate_detected = Column(Boolean, default=False)
    duplicate_matched_offer_id = Column(String, nullable=True)
    similarity_score = Column(Float, default=0.0)
    similarity_matched_offer_id = Column(String, nullable=True)
    company_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    offer = relationship("Offer", back_populates="verification_report")
    findings = relationship("VerificationFinding", back_populates="report", cascade="all, delete-orphan")

class VerificationFinding(Base):
    __tablename__ = "verification_findings"

    id = Column(String, primary_key=True, default=generate_uuid)
    report_id = Column(String, ForeignKey("verification_reports.id"), nullable=False, index=True)
    finding_type = Column(String, nullable=False)
    severity = Column(String, default=FindingSeverity.LOW.value)
    evidence = Column(Text, nullable=False)
    explanation = Column(Text, nullable=False)
    detection_method = Column(String, nullable=False)
    confidence = Column(Float, default=1.0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    report = relationship("VerificationReport", back_populates="findings")

class ConsentRequest(Base):
    __tablename__ = "consent_requests"

    id = Column(String, primary_key=True, default=generate_uuid)
    candidate_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    hr_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    offer_id = Column(String, ForeignKey("offers.id"), nullable=False, index=True)
    purpose = Column(String, nullable=False)
    requested_fields = Column(Text, nullable=False)  # JSON array string: ["ctc", "fixed_comp", "variable_comp", "joining_date"]
    permitted_fields = Column(Text, nullable=True)   # JSON array string
    status = Column(String, default=ConsentStatus.PENDING.value, index=True)
    valid_until = Column(DateTime, nullable=True, index=True)
    revoked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    candidate = relationship("User", foreign_keys=[candidate_id], back_populates="consent_requests_as_candidate")
    hr = relationship("User", foreign_keys=[hr_id], back_populates="consent_requests_as_hr")
    offer = relationship("Offer", back_populates="consent_requests")
    access_logs = relationship("ConsentAccessLog", back_populates="consent", cascade="all, delete-orphan")

class ConsentAccessLog(Base):
    __tablename__ = "consent_access_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    consent_id = Column(String, ForeignKey("consent_requests.id"), nullable=False, index=True)
    hr_id = Column(String, ForeignKey("users.id"), nullable=False)
    accessed_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    accessed_fields = Column(Text, nullable=False)
    ip_address = Column(String, nullable=True)

    consent = relationship("ConsentRequest", back_populates="access_logs")

class FraudReport(Base):
    __tablename__ = "fraud_reports"

    id = Column(String, primary_key=True, default=generate_uuid)
    reporter_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    reported_company = Column(String, nullable=False)
    reported_recruiter_email = Column(String, nullable=True)
    incident_description = Column(Text, nullable=False)
    evidence_text = Column(Text, nullable=True)
    status = Column(String, default=FraudReportStatus.SUBMITTED.value, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    reporter = relationship("User", back_populates="fraud_reports")
    evidence_files = relationship("FraudEvidence", back_populates="report", cascade="all, delete-orphan")
    decision = relationship("InvestigationDecision", back_populates="report", uselist=False, cascade="all, delete-orphan")
    confirmed_record = relationship("ConfirmedFraudRecord", back_populates="report", uselist=False)

class FraudEvidence(Base):
    __tablename__ = "fraud_evidence"

    id = Column(String, primary_key=True, default=generate_uuid)
    report_id = Column(String, ForeignKey("fraud_reports.id"), nullable=False, index=True)
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_type = Column(String, nullable=False)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    report = relationship("FraudReport", back_populates="evidence_files")

class InvestigationDecision(Base):
    __tablename__ = "investigation_decisions"

    id = Column(String, primary_key=True, default=generate_uuid)
    report_id = Column(String, ForeignKey("fraud_reports.id"), nullable=False, unique=True, index=True)
    admin_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    decision = Column(String, nullable=False, index=True) # CONFIRMED or NOT_SUBSTANTIATED
    rationale = Column(Text, nullable=False)
    decision_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    report = relationship("FraudReport", back_populates="decision")
    confirmed_record = relationship("ConfirmedFraudRecord", back_populates="decision", uselist=False)

class ConfirmedFraudRecord(Base):
    __tablename__ = "confirmed_fraud_records"

    id = Column(String, primary_key=True, default=generate_uuid)
    case_number = Column(String, unique=True, index=True, nullable=False)
    report_id = Column(String, ForeignKey("fraud_reports.id"), nullable=False, unique=True)
    decision_id = Column(String, ForeignKey("investigation_decisions.id"), nullable=False, unique=True)
    entity_name = Column(String, index=True, nullable=False)
    fraud_type = Column(String, nullable=False)
    public_summary = Column(Text, nullable=False)
    evidence_summary = Column(Text, nullable=False)
    status = Column(String, default=ConfirmedFraudStatus.ACTIVE.value, index=True)
    published_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    report = relationship("FraudReport", back_populates="confirmed_record")
    decision = relationship("InvestigationDecision", back_populates="confirmed_record")
    appeals = relationship("Appeal", back_populates="confirmed_record", cascade="all, delete-orphan")

class Appeal(Base):
    __tablename__ = "appeals"

    id = Column(String, primary_key=True, default=generate_uuid)
    confirmed_record_id = Column(String, ForeignKey("confirmed_fraud_records.id"), nullable=False, index=True)
    appellant_name = Column(String, nullable=False)
    appellant_email = Column(String, nullable=False)
    appeal_grounds = Column(Text, nullable=False)
    status = Column(String, default=AppealStatus.APPEAL_SUBMITTED.value, index=True)
    admin_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    reviewed_at = Column(DateTime, nullable=True)

    confirmed_record = relationship("ConfirmedFraudRecord", back_populates="appeals")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, nullable=True, index=True)
    action = Column(String, nullable=False, index=True)
    resource_type = Column(String, nullable=False, index=True)
    resource_id = Column(String, nullable=False, index=True)
    details = Column(Text, nullable=False)
    ip_address = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String, default="INFO")  # INFO, SUCCESS, WARNING, CRITICAL
    category = Column(String, default="GENERAL")  # VERIFICATION, CONSENT, FRAUD, SECURITY
    is_read = Column(Boolean, default=False, index=True)
    link = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    user = relationship("User", backref="notifications")
