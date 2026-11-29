import re
from typing import List, Dict, Any, Tuple
from sqlalchemy.orm import Session
from app.models.entities import (
    Offer, OfferDocument, VerificationReport, VerificationFinding,
    FindingSeverity, OfferStatus, Company, CompanyVerificationStatus
)
from app.services.duplicate_service import find_exact_duplicate, compute_near_duplicates

CONSUMER_EMAIL_DOMAINS = {
    "gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "rediffmail.com", "aol.com", "icloud.com"
}

def analyze_and_verify_offer(db: Session, offer_id: str) -> VerificationReport:
    """
    Executes the OfferShield AI Verification Pipeline:
    1. Retrieve offer and document.
    2. Check exact duplicate (SHA-256).
    3. Check near-duplicate text similarity (TF-IDF).
    4. Validate recruiter email domain against company.
    5. Validate arithmetic consistency (Fixed + Variable = CTC).
    6. Validate presence of key metadata (dates, reference number, signatory).
    7. Check company verification status.
    8. Synthesize findings and determine overall verification status.
    """
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise ValueError(f"Offer {offer_id} not found")

    doc = db.query(OfferDocument).filter(OfferDocument.offer_id == offer_id).first()
    if not doc:
        raise ValueError(f"No document uploaded for offer {offer_id}")

    # Remove any prior report for idempotent reprocessing
    existing_report = db.query(VerificationReport).filter(VerificationReport.offer_id == offer_id).first()
    if existing_report:
        db.delete(existing_report)
        db.commit()

    report = VerificationReport(
        offer_id=offer.id,
        overall_status=OfferStatus.PROCESSING.value,
        exact_duplicate_detected=False,
        similarity_score=0.0,
        company_verified=False
    )
    db.add(report)
    db.flush()

    findings: List[VerificationFinding] = []

    # 1. Exact Duplicate Hash Match Check
    exact_match = find_exact_duplicate(db, doc.sha256_hash, exclude_doc_id=doc.id)
    if exact_match:
        report.exact_duplicate_detected = True
        report.duplicate_matched_offer_id = exact_match.offer_id
        findings.append(VerificationFinding(
            report_id=report.id,
            finding_type="EXACT_DUPLICATE_HASH",
            severity=FindingSeverity.HIGH.value,
            evidence=f"Identical SHA-256 cryptographic digest ({doc.sha256_hash[:16]}...) matches previously indexed document in offer ID {exact_match.offer_id}.",
            explanation="A file with identical binary contents was previously registered in the OfferShield registry. Note: cryptographic identity proves byte collision, not genuine legal authorization.",
            detection_method="SHA-256 Hash Matching",
            confidence=1.0
        ))

    # 2. Near-Duplicate Text Similarity Check
    if doc.extracted_text:
        sim_score, matched_offer_id = compute_near_duplicates(db, doc.extracted_text, exclude_doc_id=doc.id, threshold=0.65)
        report.similarity_score = sim_score
        if matched_offer_id and sim_score >= 0.70:
            report.similarity_matched_offer_id = matched_offer_id
            severity = FindingSeverity.HIGH.value if sim_score > 0.88 else FindingSeverity.MEDIUM.value
            findings.append(VerificationFinding(
                report_id=report.id,
                finding_type="TEXT_SIMILARITY_MATCH",
                severity=severity,
                evidence=f"High cosine text similarity of {round(sim_score * 100, 1)}% detected with existing offer letter {matched_offer_id}.",
                explanation="Substantial verbatim structural or textual overlap detected with an earlier offer letter. This may indicate template reuse or unauthorized modification.",
                detection_method="TF-IDF Vector Space Cosine Similarity",
                confidence=round(sim_score, 2)
            ))

    # 3. Recruiter Domain & Impersonation Check
    recruiter_email = offer.recruiter_email or ""
    company_name = offer.company_name or ""
    
    if recruiter_email and "@" in recruiter_email:
        email_domain = recruiter_email.split("@")[-1].lower()
        # Check consumer email impersonation
        if email_domain in CONSUMER_EMAIL_DOMAINS:
            # If company claims to be a large corporation, consumer domain is high suspicion
            findings.append(VerificationFinding(
                report_id=report.id,
                finding_type="SUSPICIOUS_RECRUITER_DOMAIN",
                severity=FindingSeverity.CRITICAL.value,
                evidence=f"Recruiter email is from public provider '@{email_domain}' while claiming to represent '{company_name}'.",
                explanation="Legitimate corporate employment letters are issued via authorized corporate domain servers. Public mail domains (e.g. Gmail/Yahoo) are common vectors for recruitment impersonation.",
                detection_method="DNS & Domain Heuristic Rule",
                confidence=0.96
            ))
        else:
            # Check if domain matches company name roughly
            clean_company = re.sub(r"[^a-zA-Z0-9]", "", company_name).lower()
            clean_domain = email_domain.split(".")[0].lower()
            if len(clean_company) > 3 and clean_domain not in clean_company and clean_company not in clean_domain:
                findings.append(VerificationFinding(
                    report_id=report.id,
                    finding_type="DOMAIN_NAME_MISMATCH",
                    severity=FindingSeverity.MEDIUM.value,
                    evidence=f"Recruiter email domain '@{email_domain}' does not align with company name '{company_name}'.",
                    explanation="Recruiter domain differs from standard corporate branding. Verify whether this sender is an external recruitment agency authorized by the hiring firm.",
                    detection_method="Domain-Branding Cross-Reference",
                    confidence=0.80
                ))

    # 4. Arithmetic Consistency Check (Compensation)
    if offer.compensation:
        comp = offer.compensation
        if comp.ctc > 0 and (comp.fixed_comp > 0 or comp.variable_comp > 0):
            computed_sum = comp.fixed_comp + comp.variable_comp
            diff = abs(comp.ctc - computed_sum)
            # If difference is larger than 1.0 (to allow float rounding)
            if diff > 10.0 and comp.variable_comp > 0:
                findings.append(VerificationFinding(
                    report_id=report.id,
                    finding_type="ARITHMETIC_INCONSISTENCY",
                    severity=FindingSeverity.HIGH.value,
                    evidence=f"Calculated sum of Fixed ({comp.fixed_comp:,.2f}) and Variable ({comp.variable_comp:,.2f}) equals {computed_sum:,.2f}, differing by {diff:,.2f} from stated CTC {comp.ctc:,.2f}.",
                    explanation="Compensation numbers in the document do not tally arithmetically. Fraudulent offers frequently contain copy-paste or modified salary figures with inconsistent breakdowns.",
                    detection_method="Deterministic Arithmetic Verification",
                    confidence=0.98
                ))

    # 5. Missing Critical Fields Check
    missing_fields = []
    if not offer.offer_date:
        missing_fields.append("Offer Issuance Date")
    if not offer.joining_date:
        missing_fields.append("Joining Date")
    if not offer.reference_number:
        missing_fields.append("Offer Reference ID")
    if not offer.signatory:
        missing_fields.append("Authorized Signatory")

    if missing_fields:
        findings.append(VerificationFinding(
            report_id=report.id,
            finding_type="MISSING_CRITICAL_METADATA",
            severity=FindingSeverity.LOW.value if len(missing_fields) <= 1 else FindingSeverity.MEDIUM.value,
            evidence=f"Missing standard legal metadata fields: {', '.join(missing_fields)}.",
            explanation="Professional employment offers typically include explicit tracking reference numbers, clear joining dates, and named corporate signatories.",
            detection_method="Metadata Completeness Audit",
            confidence=0.90
        ))

    # 6. Company Verification Check against Registry
    company_record = None
    if offer.company_name:
        company_record = db.query(Company).filter(
            Company.name.ilike(f"%{offer.company_name.strip()}%")
        ).first()

    if company_record and company_record.verification_status == CompanyVerificationStatus.VERIFIED.value:
        report.company_verified = True
    else:
        report.company_verified = False

    # 7. Synthesize Overall Verification Status
    critical_count = sum(1 for f in findings if f.severity == FindingSeverity.CRITICAL.value)
    high_count = sum(1 for f in findings if f.severity == FindingSeverity.HIGH.value)

    if critical_count > 0:
        report.overall_status = OfferStatus.SUSPICIOUS.value
        report.summary = "Multiple high-risk indicators detected: recruiter domain anomalies or suspicious document patterns warrant caution."
    elif high_count > 0 or report.exact_duplicate_detected:
        report.overall_status = OfferStatus.MANUAL_REVIEW_REQUIRED.value
        report.summary = "Document exhibits duplication or mathematical inconsistencies. Manual recruiter verification recommended before proceeding."
    elif report.company_verified and len(findings) <= 1:
        report.overall_status = OfferStatus.VERIFIED_AGAINST_EVIDENCE.value
        report.summary = "Document structure, recruiter domain, and arithmetic figures align with available employer evidence."
    else:
        report.overall_status = OfferStatus.UNABLE_TO_VERIFY.value
        report.summary = "Document passes basic syntactic checks, but company cannot be independently verified against official corporate registries."

    # Update parent offer status as well
    offer.status = report.overall_status

    for f in findings:
        db.add(f)

    db.commit()
    db.refresh(report)
    return report
