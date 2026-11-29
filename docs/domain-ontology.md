# OfferShield AI — Domain Ontology & Entity Model

## 1. Domain Entities & Cardinality

### Identity Subdomain
- **User**: Root security principal. Roles: `candidate`, `hr`, `admin`.
- **CandidateProfile**: Owns private employment documents and compensation records.
- **HRProfile**: Belongs to an employer organization; issues verification and consent requests.

### Organization Subdomain
- **Company**: Official employer entity (`name`, `domain`, `verification_status`).
- **AuthorizedRecruiter**: Association between a verified corporate domain and recruiters.

### Document Subdomain
- **Offer**: High-level employment offer record belonging to a Candidate.
- **OfferDocument**: Physical uploaded file (`file_path`, `file_size`, `mime_type`, `sha256_hash`, `extracted_text`). Cardinality: 1 Offer to N Documents (versions).
- **CompensationRecord**: Structured compensation data (`ctc`, `fixed_comp`, `variable_comp`, `currency`). Cardinality: 1 Offer to 1 CompensationRecord.
- **VerificationReport**: Audit report (`overall_status`, `exact_duplicate_detected`, `similarity_score`, `company_verified`).
- **VerificationFinding**: Individual finding (`finding_type`, `severity`, `evidence`, `explanation`, `detection_method`, `confidence`).

### Consent Subdomain
- **ConsentRequest**: Formal access request initiated by HR (`candidate_id`, `hr_id`, `offer_id`, `purpose`, `requested_fields`, `permitted_fields`, `status`, `valid_until`).
- **ConsentAccessLog**: Tamper-evident ledger of every read attempt by HR on candidate compensation.

### Fraud Governance Subdomain
- **FraudReport**: Incident allegation submitted by Candidate or HR.
- **FraudEvidence**: Uploaded supporting documentation or links.
- **InvestigationDecision**: Formal administrative ruling (`admin_id`, `decision: CONFIRMED | NOT_SUBSTANTIATED`, `rationale`).
- **ConfirmedFraudRecord**: Public record in the verified fraud registry. Case number format: `OFF-FRD-YYYY-NNNN`.
- **Appeal**: Challenge lodged against a confirmed fraud record.

## 2. Critical Domain Distinctions

| Concept A | Concept B | Why They Must Not Be Confused |
|---|---|---|
| **Document Integrity** | **Document Authenticity** | A file's SHA-256 hash proves it hasn't changed since upload; it does NOT prove the offer was legally issued by an authorized company. |
| **Company Existence** | **Company Authorization** | A company existing in a database does not prove the specific recruiter or email address had legal authority to issue employment agreements. |
| **OCR Confidence** | **Fraud Confidence** | High OCR confidence simply means characters were read clearly; it has zero correlation with whether the letter is genuine or counterfeit. |
| **Duplicate Match** | **Proof of Fraud** | Duplicate files may result from accidental re-upload or internal re-indexing; duplicate detection requires administrative review before classification. |
| **Suspicious Activity** | **Confirmed Fraud** | Flags and heuristics indicate risk anomalies; confirmed fraud requires formal investigative decisions with substantiated evidence. |
| **Candidate Claim** | **Verified Fact** | Self-reported compensation figures are claims until verified against employer records and official document evidence. |
| **Consent Grant** | **Unrestricted Access** | Consent is scoped to explicit fields and a defined expiry; it never grants carte blanche access to a candidate's full profile. |
| **AI Prediction** | **Administrative Decision** | Automated heuristics surface risk indicators; humans record official legal and regulatory outcomes. |
