import os
import hashlib
from fastapi import HTTPException
from app.services.duplicate_service import calculate_sha256
from app.services.ocr_service import extract_structured_fields
from app.services.verification_service import analyze_and_verify_offer
from app.services.consent_service import (
    create_consent_request, grant_consent, revoke_consent, access_compensation_data
)
from app.services.fraud_service import (
    submit_fraud_report, record_investigation_decision, get_confirmed_fraud_registry
)
from app.models.entities import (
    Offer, OfferDocument, CompensationRecord, OfferStatus, FindingSeverity
)

def test_sha256_and_duplicate_detection(tmp_path):
    # Test SHA-256 calculation
    sample_file = tmp_path / "test_offer.txt"
    sample_file.write_text("OFFER LETTER TO ALEX RIVERA AT TECHCORP", encoding="utf-8")
    
    hash_1 = calculate_sha256(str(sample_file))
    expected_hash = hashlib.sha256("OFFER LETTER TO ALEX RIVERA AT TECHCORP".encode("utf-8")).hexdigest()
    assert hash_1 == expected_hash

def test_ocr_structured_extraction():
    text = """
    EMPLOYMENT OFFER
    Date: 15 October 2026
    Offer to: Sarah Connor
    Company: Google India
    Designation: Senior Software Engineer
    Joining Date: 01 December 2026
    Total Compensation: INR 2,800,000 per annum
    Fixed Component: INR 2,200,000
    Variable Component: INR 600,000
    Recruiter: sjenkins@google.com
    Reference: GOOG-2026-881
    """
    fields, conf = extract_structured_fields(text)
    assert fields["candidate_name"] == "Sarah Connor"
    assert fields["company_name"] == "Google"
    assert fields["job_title"] == "Senior Software Engineer"
    assert fields["ctc"] == 2800000.0
    assert fields["fixed_comp"] == 2200000.0
    assert fields["variable_comp"] == 600000.0
    assert fields["recruiter_email"] == "sjenkins@google.com"
    assert fields["reference_number"] == "GOOG-2026-881"

def test_verification_heuristic_domain_and_arithmetic(db_session, seed_users, tmp_path):
    candidate = seed_users["candidate"]
    
    # 1. Test suspicious offer with consumer email + arithmetic mismatch
    file_path = tmp_path / "suspicious.txt"
    content = "Welcome to Microsoft! Recruiter: msft.recruiter2026@gmail.com"
    file_path.write_text(content, encoding="utf-8")

    offer = Offer(
        candidate_id=candidate.id,
        company_name="Microsoft",
        job_title="Lead Architect",
        recruiter_email="msft.recruiter2026@gmail.com"
    )
    db_session.add(offer)
    db_session.flush()

    doc = OfferDocument(
        offer_id=offer.id,
        file_name="suspicious.txt",
        file_path=str(file_path),
        file_size=len(content),
        mime_type="text/plain",
        sha256_hash="dummy_hash_1",
        extracted_text=content
    )
    db_session.add(doc)

    # Arithmetic mismatch: CTC 30L != Fixed 15L + Variable 5L (sums to 20L, differs by 10L)
    comp = CompensationRecord(
        offer_id=offer.id,
        candidate_id=candidate.id,
        ctc=3000000.0,
        fixed_comp=1500000.0,
        variable_comp=500000.0
    )
    db_session.add(comp)
    db_session.commit()

    report = analyze_and_verify_offer(db_session, offer.id)
    assert report.overall_status == OfferStatus.SUSPICIOUS.value

    finding_types = [f.finding_type for f in report.findings]
    assert "SUSPICIOUS_RECRUITER_DOMAIN" in finding_types
    assert "ARITHMETIC_INCONSISTENCY" in finding_types

def test_consent_vault_security_invariants(db_session, seed_users):
    candidate = seed_users["candidate"]
    hr = seed_users["hr"]

    offer = Offer(
        candidate_id=candidate.id,
        company_name="TechCorp",
        job_title="Staff Engineer"
    )
    db_session.add(offer)
    db_session.flush()

    comp = CompensationRecord(
        offer_id=offer.id,
        candidate_id=candidate.id,
        ctc=2500000.0,
        fixed_comp=2000000.0,
        variable_comp=500000.0
    )
    db_session.add(comp)
    db_session.commit()

    # Invariant 1: HR cannot access compensation without active consent
    req = create_consent_request(
        db=db_session,
        hr_id=hr.id,
        candidate_id=candidate.id,
        offer_id=offer.id,
        purpose="Pre-employment screening",
        requested_fields=["ctc", "fixed_comp", "variable_comp"]
    )
    assert req.status == "PENDING"

    # HR attempts access before grant -> MUST raise 403 Forbidden
    try:
        access_compensation_data(db_session, req.id, hr.id)
        assert False, "Should have raised 403 Forbidden"
    except HTTPException as e:
        assert e.status_code == 403
        assert "Access Pending" in e.detail

    # Invariant 2: Candidate grants consent with permitted fields
    granted = grant_consent(
        db=db_session,
        consent_id=req.id,
        candidate_id=candidate.id,
        permitted_fields=["ctc"], # candidate permits ONLY ctc, not fixed/variable
        valid_days=7
    )
    assert granted.status == "GRANTED"

    # HR accesses data -> receives strictly permitted fields
    data = access_compensation_data(db_session, req.id, hr.id)
    assert data["status"] == "AUTHORIZED"
    assert data["compensation_data"]["ctc"] == 2500000.0
    assert "fixed_comp" not in data["compensation_data"] # Masked!

    # Invariant 3: Candidate revokes consent -> subsequent access immediately blocked
    revoked = revoke_consent(db=db_session, consent_id=req.id, candidate_id=candidate.id)
    assert revoked.status == "REVOKED"

    try:
        access_compensation_data(db_session, req.id, hr.id)
        assert False, "Should have raised 403 Forbidden after revocation"
    except HTTPException as e:
        assert e.status_code == 403
        assert "revoked" in e.detail.lower()

def test_fraud_governance_registry_invariants(db_session, seed_users):
    candidate = seed_users["candidate"]
    admin = seed_users["admin"]

    # Invariant 1: Unverified allegations NEVER appear in the public registry
    report = submit_fraud_report(
        db=db_session,
        reporter_id=candidate.id,
        reported_company="Fraudulent Recruitment Agency XYZ",
        incident_description="Demanded advance training security deposit."
    )
    assert report.status == "SUBMITTED"

    public_registry = get_confirmed_fraud_registry(db_session)
    # The submitted report must NOT appear in public registry
    assert not any(r.entity_name == "Fraudulent Recruitment Agency XYZ" for r in public_registry)

    # Invariant 2: Only confirmed decision enters confirmed fraud registry
    decision, confirmed_record = record_investigation_decision(
        db=db_session,
        admin_id=admin.id,
        report_id=report.id,
        decision_outcome="CONFIRMED",
        rationale="Investigation confirmed illegal advance fee solicitation under forged company names.",
        fraud_type="Advance Fee Recruitment Fraud"
    )
    assert decision.decision == "CONFIRMED"
    assert confirmed_record is not None
    assert confirmed_record.case_number.startswith("OFF-FRD-2026-")

    # Now the confirmed case MUST appear in the public registry
    updated_registry = get_confirmed_fraud_registry(db_session)
    assert any(r.case_number == confirmed_record.case_number for r in updated_registry)

def test_consent_empty_fields_and_revocation_idempotence(db_session, seed_users):
    candidate = seed_users["candidate"]
    hr = seed_users["hr"]

    offer = Offer(
        candidate_id=candidate.id,
        company_name="TechCorp",
        job_title="Security Engineer"
    )
    db_session.add(offer)
    db_session.flush()

    req = create_consent_request(
        db=db_session,
        hr_id=hr.id,
        candidate_id=candidate.id,
        offer_id=offer.id,
        purpose="Verification test",
        requested_fields=["ctc"]
    )

    # Constraint Check 1: Granting empty permitted fields must fail with 400
    try:
        grant_consent(
            db=db_session,
            consent_id=req.id,
            candidate_id=candidate.id,
            permitted_fields=[]
        )
        assert False, "Should reject empty permitted_fields"
    except HTTPException as e:
        assert e.status_code == 400
        assert "empty" in e.detail.lower()

    # Grant valid consent
    grant_consent(
        db=db_session,
        consent_id=req.id,
        candidate_id=candidate.id,
        permitted_fields=["ctc"]
    )

    # Revoke consent
    revoked1 = revoke_consent(db=db_session, consent_id=req.id, candidate_id=candidate.id)
    assert revoked1.status == "REVOKED"

    # Constraint Check 2: Idempotent revocation (revoking again does not throw or corrupt state)
    revoked2 = revoke_consent(db=db_session, consent_id=req.id, candidate_id=candidate.id)
    assert revoked2.status == "REVOKED"

    # Constraint Check 3: Cannot re-grant an already revoked consent
    try:
        grant_consent(
            db=db_session,
            consent_id=req.id,
            candidate_id=candidate.id,
            permitted_fields=["ctc"]
        )
        assert False, "Should reject re-granting revoked consent"
    except HTTPException as e:
        assert e.status_code == 400
        assert "revoked" in e.detail.lower()

def test_tenant_document_isolation_and_rbac(db_session, seed_users):
    candidate1 = seed_users["candidate"]
    
    # Create Candidate 2
    from app.models.entities import User
    from app.core.security import get_password_hash
    candidate2 = User(
        email="candidate2@test.com",
        hashed_password=get_password_hash("password123"),
        full_name="Candidate Two",
        role="candidate"
    )
    db_session.add(candidate2)
    db_session.flush()

    # Offer owned by Candidate 1
    offer1 = Offer(
        candidate_id=candidate1.id,
        company_name="Acme Corp",
        job_title="Developer"
    )
    db_session.add(offer1)
    db_session.commit()

    # Verify Candidate 2 cannot grant/revoke Candidate 1's consent
    hr = seed_users["hr"]
    req = create_consent_request(
        db=db_session,
        hr_id=hr.id,
        candidate_id=candidate1.id,
        offer_id=offer1.id,
        purpose="Screening",
        requested_fields=["ctc"]
    )

    # Candidate 2 attempts to grant Candidate 1's consent -> 403 Forbidden
    try:
        grant_consent(db=db_session, consent_id=req.id, candidate_id=candidate2.id, permitted_fields=["ctc"])
        assert False, "Candidate 2 should be forbidden from granting Candidate 1's consent"
    except HTTPException as e:
        assert e.status_code == 403

    # Candidate 2 attempts to revoke Candidate 1's consent -> 403 Forbidden
    try:
        revoke_consent(db=db_session, consent_id=req.id, candidate_id=candidate2.id)
        assert False, "Candidate 2 should be forbidden from revoking Candidate 1's consent"
    except HTTPException as e:
        assert e.status_code == 403


def test_security_headers_middleware():
    from fastapi.testclient import TestClient
    from app.main import app

    client = TestClient(app)
    response = client.get("/api/health")
    assert response.status_code == 200

    # OWASP Headers must be injected by SecurityHeadersMiddleware
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("X-Frame-Options") == "DENY"
    assert response.headers.get("X-XSS-Protection") == "1; mode=block"
    assert response.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "max-age=31536000" in response.headers.get("Strict-Transport-Security", "")


def test_magic_byte_file_signature_validation(tmp_path):
    from app.api.v1.offers import validate_magic_bytes

    # 1. Valid PDF file
    valid_pdf = tmp_path / "legit_offer.pdf"
    valid_pdf.write_bytes(b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n1 0 obj\n<<>>\nendobj")
    assert validate_magic_bytes(str(valid_pdf), ".pdf") is True

    # 2. Valid PNG file
    valid_png = tmp_path / "stamp.png"
    valid_png.write_bytes(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR")
    assert validate_magic_bytes(str(valid_png), ".png") is True

    # 3. Valid JPEG file
    valid_jpeg = tmp_path / "seal.jpg"
    valid_jpeg.write_bytes(b"\xff\xd8\xff\xe0\x00\x10JFIF")
    assert validate_magic_bytes(str(valid_jpeg), ".jpg") is True

    # 4. Valid UTF-8 Text file
    valid_txt = tmp_path / "notes.txt"
    valid_txt.write_bytes(b"Offer terms and conditions agreed by candidate.")
    assert validate_magic_bytes(str(valid_txt), ".txt") is True

    # 5. Spoofed PE executable disguised as .pdf
    spoofed_exe_pdf = tmp_path / "malicious.pdf"
    spoofed_exe_pdf.write_bytes(b"MZ\x90\x00\x03\x00\x00\x00\x04\x00")
    assert validate_magic_bytes(str(spoofed_exe_pdf), ".pdf") is False

    # 6. Spoofed shell script disguised as .pdf
    spoofed_sh_pdf = tmp_path / "script.pdf"
    spoofed_sh_pdf.write_bytes(b"#!/bin/bash\nrm -rf /")
    assert validate_magic_bytes(str(spoofed_sh_pdf), ".pdf") is False

    # 7. Disguised binary with null bytes in .txt
    spoofed_txt = tmp_path / "binary.txt"
    spoofed_txt.write_bytes(b"legit\x00payload\x00secret")
    assert validate_magic_bytes(str(spoofed_txt), ".txt") is False


def test_user_registration_and_duplicate_prevention(db_session):
    from app.api.v1.auth import register
    from app.schemas.dtos import UserRegisterRequest
    from app.models.entities import AuditLog

    req = UserRegisterRequest(
        email="new_candidate@offershield.io",
        password="SafePassword2026!",
        full_name="Samantha Ray",
        role="candidate"
    )
    result = register(req=req, db=db_session)
    assert result["user"]["email"] == "new_candidate@offershield.io"
    assert result["user"]["full_name"] == "Samantha Ray"
    assert result["access_token"] is not None

    # Audit log check
    audit = db_session.query(AuditLog).filter(
        AuditLog.action == "USER_REGISTERED",
        AuditLog.resource_id == result["user"]["id"]
    ).first()
    assert audit is not None

    # Invariant: Duplicate registration with case-insensitive collision MUST fail
    dup_req = UserRegisterRequest(
        email="NEW_CANDIDATE@OFFERSHIELD.IO",
        password="DifferentPassword!",
        full_name="Samantha Clone",
        role="candidate"
    )
    try:
        register(req=dup_req, db=db_session)
        assert False, "Should reject duplicate user registration"
    except HTTPException as e:
        assert e.status_code == 400
        assert "already exists" in e.detail.lower()


def test_profile_update_and_audit_trail(db_session, seed_users):
    from app.api.v1.auth import update_me
    from app.schemas.dtos import UserUpdateRequest
    from app.models.entities import AuditLog

    candidate = seed_users["candidate"]
    payload = {"sub": candidate.id, "email": candidate.email, "role": candidate.role}

    update_dto = UserUpdateRequest(
        full_name="Alex Rivera, Lead Engineer",
        phone="+1 555 987 6543",
        location="San Francisco, CA",
        bio="Full-stack security & verification specialist."
    )
    updated_user = update_me(req=update_dto, payload=payload, db=db_session)
    assert updated_user.full_name == "Alex Rivera, Lead Engineer"
    assert updated_user.phone == "+1 555 987 6543"

    # Invariant: Verify audit trail captures the profile update
    audit = db_session.query(AuditLog).filter(
        AuditLog.action == "USER_PROFILE_UPDATED",
        AuditLog.user_id == candidate.id
    ).first()
    assert audit is not None
    assert "profile details updated" in audit.details.lower()


def test_notification_creation_and_read_state(db_session, seed_users):
    from app.api.v1.notifications import seed_default_notifications_for_user
    from app.models.entities import Notification

    candidate = seed_users["candidate"]
    seed_default_notifications_for_user(db=db_session, user=candidate)

    notifs = db_session.query(Notification).filter(Notification.user_id == candidate.id).all()
    assert len(notifs) >= 3

    # Mark the first notification as read
    first_notif = notifs[0]
    assert first_notif.is_read is False
    first_notif.is_read = True
    db_session.commit()

    db_session.refresh(first_notif)
    assert first_notif.is_read is True


def test_platform_services_registry_integrity():
    from app.api.v1.auth import get_platform_services

    services_data = get_platform_services()
    assert services_data["system_status"] == "ALL_SYSTEMS_OPERATIONAL"
    assert float(services_data["overall_health"].rstrip("%")) >= 99.0

    service_ids = [s["id"] for s in services_data["services"]]
    assert "svc_fingerprint_vault" in service_ids
    assert "svc_compensation_vault" in service_ids


def test_appeal_submission_and_resolution_lifecycle(db_session, seed_users):
    from app.services.fraud_service import submit_appeal, review_appeal
    from app.models.entities import AppealStatus, ConfirmedFraudStatus

    candidate = seed_users["candidate"]
    admin = seed_users["admin"]

    # 1. Create a fraud report and record confirmed decision
    rep = submit_fraud_report(
        db=db_session,
        reporter_id=candidate.id,
        reported_company="Apex Global Recruitment",
        incident_description="Fake offer letters issued requesting money."
    )
    decision, confirmed_record = record_investigation_decision(
        db=db_session,
        admin_id=admin.id,
        report_id=rep.id,
        decision_outcome="CONFIRMED",
        rationale="Evidence substantiated counterfeit letterhead usage."
    )
    assert confirmed_record.status == ConfirmedFraudStatus.ACTIVE.value

    # 2. Appellant submits an appeal
    appeal = submit_appeal(
        db=db_session,
        confirmed_record_id=confirmed_record.id,
        appellant_name="Legal Counsel Apex",
        appellant_email="legal@apex-global.com",
        appeal_grounds="The incident was committed by an unauthorized third party using our brand."
    )
    assert appeal.status == AppealStatus.APPEAL_SUBMITTED.value

    # Verify status changed to APPEALED on the public record
    db_session.refresh(confirmed_record)
    assert confirmed_record.status == ConfirmedFraudStatus.APPEALED.value

    # 3. Admin reviews and upholds appeal
    reviewed_appeal = review_appeal(
        db=db_session,
        appeal_id=appeal.id,
        admin_id=admin.id,
        decision=AppealStatus.UPHELD.value,
        admin_notes="Appeal review complete. Domain hijack confirmed, third-party rogue entity."
    )
    assert reviewed_appeal.status == AppealStatus.UPHELD.value


def test_consent_expiration_boundary_enforcement(db_session, seed_users):
    from datetime import datetime, timedelta, timezone
    from app.models.entities import ConsentStatus

    candidate = seed_users["candidate"]
    hr = seed_users["hr"]

    offer = Offer(
        candidate_id=candidate.id,
        company_name="Stripe",
        job_title="Security Architect"
    )
    db_session.add(offer)
    db_session.flush()

    comp = CompensationRecord(
        offer_id=offer.id,
        candidate_id=candidate.id,
        ctc=3500000.0,
        fixed_comp=3000000.0,
        variable_comp=500000.0
    )
    db_session.add(comp)
    db_session.commit()

    req = create_consent_request(
        db=db_session,
        hr_id=hr.id,
        candidate_id=candidate.id,
        offer_id=offer.id,
        purpose="Verification",
        requested_fields=["ctc"]
    )
    grant_consent(
        db=db_session,
        consent_id=req.id,
        candidate_id=candidate.id,
        permitted_fields=["ctc"],
        valid_days=7
    )

    # Artificially expire the consent timestamp
    req.valid_until = datetime.now(timezone.utc) - timedelta(hours=2)
    db_session.commit()

    # Attempt access: MUST raise 403 Forbidden with expired notice
    try:
        access_compensation_data(db_session, req.id, hr.id)
        assert False, "Should have raised 403 Forbidden due to expired TTL"
    except HTTPException as e:
        assert e.status_code == 403
        assert "expired" in e.detail.lower()


def test_cryptographic_verification_certificate(db_session, seed_users):
    from app.api.v1.offers import get_verification_certificate
    from app.models.entities import Offer, OfferDocument, VerificationReport, OfferStatus

    candidate = seed_users["candidate"]
    offer = Offer(
        candidate_id=candidate.id,
        company_name="Google LLC",
        job_title="Senior Site Reliability Engineer"
    )
    db_session.add(offer)
    db_session.flush()

    doc = OfferDocument(
        offer_id=offer.id,
        file_name="google_offer.pdf",
        file_path="/dummy/google_offer.pdf",
        file_size=1024,
        mime_type="application/pdf",
        sha256_hash="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    )
    db_session.add(doc)

    report = VerificationReport(
        offer_id=offer.id,
        overall_status=OfferStatus.VERIFIED_AGAINST_EVIDENCE.value,
        exact_duplicate_detected=False
    )
    db_session.add(report)
    db_session.commit()

    payload = {"sub": candidate.id, "email": candidate.email, "role": candidate.role}
    cert = get_verification_certificate(id=offer.id, db=db_session, payload=payload)

    assert cert["certificate_id"].startswith("CERT-OFF-2026-")
    assert cert["company_name"] == "Google LLC"
    assert cert["document_sha256"] == "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    assert cert["verification_status"] == OfferStatus.VERIFIED_AGAINST_EVIDENCE.value
    assert len(cert["digital_signature"]) == 64  # SHA-256 HMAC hex digest
    assert "offershield.ai/verify" in cert["verification_url"]



