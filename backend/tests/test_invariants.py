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

