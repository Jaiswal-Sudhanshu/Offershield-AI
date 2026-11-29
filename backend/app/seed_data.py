import os
import hashlib
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, Base, engine
from app.core.security import get_password_hash
from app.core.config import settings
from app.models.entities import (
    User, Company, Offer, OfferDocument, CompensationRecord,
    VerificationReport, VerificationFinding, ConsentRequest,
    FraudReport, InvestigationDecision, ConfirmedFraudRecord, AuditLog,
    UserRole, CompanyVerificationStatus, OfferStatus, FindingSeverity,
    ConsentStatus, FraudReportStatus, InvestigationOutcome, ConfirmedFraudStatus
)

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # Check if already seeded
        admin_user = db.query(User).filter(User.email == "admin@offershield.io").first()
        if admin_user:
            print("[Seed] Database already seeded. Skipping.")
            return

        print("[Seed] Seeding OfferShield demo accounts and synthetic demonstration data...")

        # 1. Seed Demo Users
        candidate = User(
            email="candidate@offershield.io",
            hashed_password=get_password_hash("Password123!"),
            full_name="Alex Rivera",
            role=UserRole.CANDIDATE.value
        )
        db.add(candidate)

        hr_user = User(
            email="hr@techcorp.com",
            hashed_password=get_password_hash("Password123!"),
            full_name="Priya Sharma",
            role=UserRole.HR.value,
            company_name="TechCorp Global"
        )
        db.add(hr_user)

        admin = User(
            email="admin@offershield.io",
            hashed_password=get_password_hash("Password123!"),
            full_name="Marcus Vance",
            role=UserRole.ADMIN.value
        )
        db.add(admin)
        db.flush()

        # 2. Seed Verified Companies
        companies = [
            Company(name="Google", domain="google.com", verification_status=CompanyVerificationStatus.VERIFIED.value, official_recruiter_domain="google.com", is_known_recruiter_domain=True),
            Company(name="Microsoft", domain="microsoft.com", verification_status=CompanyVerificationStatus.VERIFIED.value, official_recruiter_domain="microsoft.com", is_known_recruiter_domain=True),
            Company(name="TechCorp Global", domain="techcorp.com", verification_status=CompanyVerificationStatus.VERIFIED.value, official_recruiter_domain="techcorp.com", is_known_recruiter_domain=True),
            Company(name="Nexus Digital", domain="nexusdigital.io", verification_status=CompanyVerificationStatus.VERIFIED.value, official_recruiter_domain="nexusdigital.io", is_known_recruiter_domain=True),
        ]
        for c in companies:
            db.add(c)
        db.flush()

        # 3. Create Sample Files in uploads
        sample_1_text = """
CONFIDENTIAL EMPLOYMENT OFFER LETTER
Date: 15 October 2026
Offer Reference: GOOG-2026-ENG-8491
Offer to: Alex Rivera

Dear Alex Rivera,
On behalf of Google, we are pleased to offer you the position of Senior Software Engineer.
Your reporting date and Joining Date: 15 December 2026.
Reporting Location: Bangalore Tech Park, India.

Compensation Details:
Total Compensation: INR 2,800,000 per annum
Fixed Component: INR 2,200,000 per annum
Variable Component: INR 600,000 per annum

Authorized Signatory: Sarah Jenkins, VP of Engineering
Contact Recruiter: sjenkins@google.com
We welcome you to Google and look forward to building the future together.
"""
        sample_1_path = os.path.join(settings.UPLOAD_DIR, "google_genuine_offer.txt")
        with open(sample_1_path, "w", encoding="utf-8") as f:
            f.write(sample_1_text.strip())
        
        sample_1_hash = hashlib.sha256(sample_1_text.strip().encode("utf-8")).hexdigest()

        # Genuine Offer Record
        offer_1 = Offer(
            candidate_id=candidate.id,
            company_name="Google",
            company_domain="google.com",
            job_title="Senior Software Engineer",
            candidate_name="Alex Rivera",
            offer_date="15 October 2026",
            joining_date="15 December 2026",
            reference_number="GOOG-2026-ENG-8491",
            recruiter_email="sjenkins@google.com",
            signatory="Sarah Jenkins",
            status=OfferStatus.VERIFIED_AGAINST_EVIDENCE.value
        )
        db.add(offer_1)
        db.flush()

        doc_1 = OfferDocument(
            offer_id=offer_1.id,
            file_name="google_senior_swe_offer.pdf",
            file_path=sample_1_path,
            file_size=len(sample_1_text.encode("utf-8")),
            mime_type="application/pdf",
            sha256_hash=sample_1_hash,
            extracted_text=sample_1_text.strip()
        )
        db.add(doc_1)

        comp_1 = CompensationRecord(
            offer_id=offer_1.id,
            candidate_id=candidate.id,
            ctc=2800000.0,
            fixed_comp=2200000.0,
            variable_comp=600000.0,
            currency="INR",
            is_verified=True
        )
        db.add(comp_1)

        report_1 = VerificationReport(
            offer_id=offer_1.id,
            overall_status=OfferStatus.VERIFIED_AGAINST_EVIDENCE.value,
            summary="Document structure, recruiter domain, and arithmetic figures align with available employer evidence.",
            exact_duplicate_detected=False,
            similarity_score=0.0,
            company_verified=True
        )
        db.add(report_1)
        db.flush()

        finding_1 = VerificationFinding(
            report_id=report_1.id,
            finding_type="OFFICIAL_DOMAIN_ALIGNED",
            severity=FindingSeverity.LOW.value,
            evidence="Recruiter email domain '@google.com' aligns with verified corporate domain registry.",
            explanation="Authentic corporate email domain verified against official entity registration.",
            detection_method="DNS & Domain Registry Cross-Check",
            confidence=0.98
        )
        db.add(finding_1)

        # 4. Seed Suspicious Offer (Consumer email impersonation)
        sample_2_text = """
APPOINTMENT LETTER — MICROSOFT INDIA
Date: 02 November 2026
Offer Reference: MSFT-OFF-90211
Candidate Name: Alex Rivera

Dear Alex Rivera,
Welcome to Microsoft! We are thrilled to offer you the role of Senior Cloud Architect.
Joining Date: 10 January 2027.

Compensation Breakdown:
Total Compensation: INR 3,500,000 per annum
Fixed Component: INR 2,500,000
Variable Component: INR 1,000,000

Authorized Signatory: John Doe
Official Recruiter: microsoft.careers.inbox2026@gmail.com
Please transfer documentation verification deposit to proceed.
"""
        sample_2_path = os.path.join(settings.UPLOAD_DIR, "microsoft_suspicious_offer.txt")
        with open(sample_2_path, "w", encoding="utf-8") as f:
            f.write(sample_2_text.strip())
        sample_2_hash = hashlib.sha256(sample_2_text.strip().encode("utf-8")).hexdigest()

        offer_2 = Offer(
            candidate_id=candidate.id,
            company_name="Microsoft",
            company_domain="gmail.com",
            job_title="Senior Cloud Architect",
            candidate_name="Alex Rivera",
            offer_date="02 November 2026",
            joining_date="10 January 2027",
            reference_number="MSFT-OFF-90211",
            recruiter_email="microsoft.careers.inbox2026@gmail.com",
            signatory="John Doe",
            status=OfferStatus.SUSPICIOUS.value
        )
        db.add(offer_2)
        db.flush()

        doc_2 = OfferDocument(
            offer_id=offer_2.id,
            file_name="microsoft_cloud_architect.pdf",
            file_path=sample_2_path,
            file_size=len(sample_2_text.encode("utf-8")),
            mime_type="application/pdf",
            sha256_hash=sample_2_hash,
            extracted_text=sample_2_text.strip()
        )
        db.add(doc_2)

        comp_2 = CompensationRecord(
            offer_id=offer_2.id,
            candidate_id=candidate.id,
            ctc=3500000.0,
            fixed_comp=2500000.0,
            variable_comp=1000000.0,
            currency="INR"
        )
        db.add(comp_2)

        report_2 = VerificationReport(
            offer_id=offer_2.id,
            overall_status=OfferStatus.SUSPICIOUS.value,
            summary="Multiple high-risk indicators detected: recruiter domain anomalies and advance deposit request warrant critical caution.",
            exact_duplicate_detected=False,
            similarity_score=0.25,
            company_verified=True
        )
        db.add(report_2)
        db.flush()

        f2_1 = VerificationFinding(
            report_id=report_2.id,
            finding_type="SUSPICIOUS_RECRUITER_DOMAIN",
            severity=FindingSeverity.CRITICAL.value,
            evidence="Recruiter email is from public provider '@gmail.com' while claiming to represent enterprise firm 'Microsoft'.",
            explanation="Major technology corporations do not conduct hiring correspondence via free public webmail addresses.",
            detection_method="DNS & Domain Heuristic Rule",
            confidence=0.99
        )
        db.add(f2_1)

        # 5. Seed Consent Request (from HR Priya to Candidate Alex)
        consent_req = ConsentRequest(
            candidate_id=candidate.id,
            hr_id=hr_user.id,
            offer_id=offer_1.id,
            purpose="Senior Engineering Background Check & Compensation Benchmark",
            requested_fields='["ctc", "fixed_comp", "variable_comp", "joining_date"]',
            permitted_fields='["ctc", "joining_date"]',
            status=ConsentStatus.GRANTED.value,
            valid_until=datetime.now(timezone.utc) + timedelta(days=14)
        )
        db.add(consent_req)

        # 6. Seed Confirmed Fraud Case in Public Registry
        fraud_rep = FraudReport(
            reporter_id=candidate.id,
            reported_company="Apex Global Recruitment Pvt Ltd",
            reported_recruiter_email="offers@apex-careers-india.org",
            incident_description="Sent counterfeit offer letters claiming to represent global multinational banks and demanding Rs 15,000 refundable security fee before issuing joining gate-pass.",
            evidence_text="Counterfeit offer letter with fabricated corporate seal, bogus bank account details, and forged HR director signature.",
            status=FraudReportStatus.CONFIRMED.value
        )
        db.add(fraud_rep)
        db.flush()

        inv_decision = InvestigationDecision(
            report_id=fraud_rep.id,
            admin_id=admin.id,
            decision=InvestigationOutcome.CONFIRMED.value,
            rationale="Investigation confirmed company does not hold valid recruitment agency license. Multiple candidates reported money solicitation under fake job titles."
        )
        db.add(inv_decision)
        db.flush()

        confirmed_reg = ConfirmedFraudRecord(
            case_number="OFF-FRD-2026-0001",
            report_id=fraud_rep.id,
            decision_id=inv_decision.id,
            entity_name="Apex Global Recruitment Pvt Ltd",
            fraud_type="Advance Fee Recruitment Fraud & Identity Forgery",
            public_summary="Entity issuing fraudulent job offers impersonating international investment banks and collecting advance security deposits.",
            evidence_summary="Verified domain spoofing, fake corporate registration number, and formal denial from impersonated financial institutions.",
            status=ConfirmedFraudStatus.ACTIVE.value
        )
        db.add(confirmed_reg)

        # 7. Seed Initial Audit Logs
        db.add(AuditLog(
            user_id=admin.id,
            action="SYSTEM_INITIALIZED",
            resource_type="system",
            resource_id="offershield-core",
            details="OfferShield AI registry and deterministic verification pipeline initialized."
        ))

        db.commit()
        print("[Seed] Successfully seeded all demonstration data and accounts!")
    except Exception as e:
        db.rollback()
        print(f"[Seed] Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
