# OfferShield AI — System Architecture

## 1. High-Level Architecture Overview

OfferShield AI is designed as a **Modular Monolith** with an integrated deterministic document intelligence engine. It avoids premature microservice sprawl while maintaining strict separation of concerns across domain boundaries.

```
+-----------------------------------------------------------------------------------------+
|                                    CLIENT LAYER                                         |
|  React 19 + TypeScript + Vite + Tailwind CSS (Vanta/Stripe Enterprise Trust Design System)|
+--------------------------------------------+--------------------------------------------+
                                             |  REST / JSON (JWT Bearer Auth)
                                             v
+-----------------------------------------------------------------------------------------+
|                                  API GATEWAY / ROUTING                                  |
|                      FastAPI v0.141 + Pydantic v2 Validation Schemas                    |
+---------+-------------------+--------------------+-------------------+------------------+
          |                   |                    |                   |
          v                   v                    v                   v
+------------------+ +-----------------+ +------------------+ +-------------------+
|  Identity & Auth | | Offer Management| | Consent Privacy  | | Fraud Governance  |
|  RBAC (Candidate,| | & Verification  | | Vault & Scopes   | | & Public Registry |
|  HR, Admin)      | | Pipeline        | | Granular Revoke  | | Appeal Lifecycle  |
+---------+--------+ +--------+--------+ +--------+---------+ +---------+---------+
          |                   |                   |                     |
          |                   v                   |                     |
          |          +-----------------+          |                     |
          |          | Document Intel: |          |                     |
          |          | - SHA-256 Hash  |          |                     |
          |          | - OCR Extraction|          |                     |
          |          | - TF-IDF Sim.   |          |                     |
          |          | - Domain Heurist|          |                     |
          |          +--------+--------+          |                     |
          |                   |                   |                     |
          +-------------------+-------------------+---------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------------------+
|                                  PERSISTENCE LAYER                                      |
|                       SQLAlchemy 2.0 ORM + PostgreSQL / SQLite                          |
|             (Normalized Schema, UUID PKs, Foreign Keys, Audit Trail Ledger)             |
+-----------------------------------------------------------------------------------------+
```

## 2. Architectural Modules

### A. Identity & Access Control Module
- Enforces role-based permissions (`candidate`, `hr`, `admin`).
- Employs bcrypt password hashing and HMAC-SHA256 JWT tokens.
- Restricts document access via resource-level ownership checks (strict IDOR protection).

### B. Document Intelligence & Verification Module
- **Stage 1 (MIME & Digest)**: Validates file type, calculates SHA-256 cryptographic digest.
- **Stage 2 (OCR & Structured Extraction)**: Extracts candidate name, company, designation, compensation (CTC, fixed, variable), dates, recruiter email, and reference number. Computes confidence scores per field.
- **Stage 3 (Duplicate Analysis)**: Queries index for exact SHA-256 collisions and calculates TF-IDF vector space cosine similarity against previous offers.
- **Stage 4 (Deterministic Heuristic Engine)**:
  - Recruiter domain cross-reference against official DNS/corporate entities. Flags consumer mailboxes (`@gmail.com`, `@yahoo.com`) for enterprise offers.
  - Arithmetic consistency verification: `Fixed + Variable == CTC`.
  - Metadata completeness audit: joining dates, reference IDs, and authorized signatories.
- **Stage 5 (Status Synthesizer)**:
  - Distinguishes AI predictions from independently verified facts.
  - Possible states: `VERIFIED_AGAINST_EVIDENCE`, `SUSPICIOUS`, `MANUAL_REVIEW_REQUIRED`, `UNABLE_TO_VERIFY`, `PROCESSING`.

### C. Compensation Privacy Vault Module
- Zero-knowledge storage model: HR cannot view compensation records without an explicit, active consent grant from the candidate.
- Scoped permissions: Candidate selects exact permitted fields (e.g., CTC and joining date only).
- Instant Revocation: Candidate can revoke access at any second. Revoked grants immediately trigger HTTP 403 Forbidden.
- Access Audit Trail: Every read attempt is recorded with requester ID, timestamp, permitted fields, and IP address.

### D. Fraud Governance & Public Registry Module
- Submission: Candidates and HR submit fraud allegations with narrative descriptions and evidence attachments.
- Lifecycle: `SUBMITTED` -> `UNDER_REVIEW` -> `EVIDENCE_REQUESTED` -> `DECISION_PENDING` -> `CONFIRMED` / `NOT_SUBSTANTIATED`.
- Mandatory Invariant: Unverified allegations are NEVER exposed publicly. Only approved administrative decisions enter the public Confirmed Fraud Registry.
- Appeals: Affected parties can file formal appeals (`APPEAL_SUBMITTED` -> `REVIEWED` -> `UPHELD` / `OVERTURNED`).
