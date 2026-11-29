# OfferShield AI — Domain Invariants

## Mandatory Business Rules & Security Constraints

The following domain invariants are strictly enforced in the OfferShield backend services and verified by automated test suites:

### 1. Resource-Level Authorization (IDOR Prevention)
- **Invariant**: Candidate A cannot view, download, or edit Candidate B's offers, documents, or verification findings.
- **Enforcement**: Every offer access endpoint validates `offer.candidate_id == payload.sub` for candidate roles.

### 2. Zero-Knowledge Compensation Privacy
- **Invariant**: HR professionals cannot access or view candidate compensation records without an active, unexpired, and unrevoked consent grant.
- **Enforcement**: `access_compensation_data()` strictly verifies `consent.status == 'GRANTED'` and `now < consent.valid_until`. Unapproved requests raise `HTTP 403 Forbidden`.

### 3. Immediate Revocation Effect
- **Invariant**: When a candidate revokes a consent grant, all subsequent access attempts are immediately blocked.
- **Enforcement**: Revocation executes within a database transaction, setting status to `REVOKED` and updating `revoked_at`. Subsequent reads immediately fail with `HTTP 403 Forbidden`.

### 4. Field-Level Masking
- **Invariant**: HR professionals only receive the specific fields permitted by the candidate in the consent grant.
- **Enforcement**: If a candidate approves `["ctc", "joining_date"]` but not `["fixed_comp", "variable_comp"]`, the backend masks unpermitted fields before returning JSON response.

### 5. Accountable Fraud Registry Invariant
- **Invariant**: Unverified allegations and submitted fraud reports can NEVER appear in the public Confirmed Fraud Registry.
- **Enforcement**: Public registry queries exclusively filter for `ConfirmedFraudRecord` with status `ACTIVE` or `APPEALED`. Reports under `SUBMITTED`, `UNDER_REVIEW`, or `NOT_SUBSTANTIATED` are completely excluded from public exposure.

### 6. Administrative Exclusivity
- **Invariant**: Non-admin users (candidates, HR) cannot approve fraud investigations, record decisions, or alter registry entries.
- **Enforcement**: Route protection via `require_role(["admin"])` on decision endpoints.

### 7. Deterministic Arithmetic Consistency
- **Invariant**: A document is not verified if the stated breakdown (`fixed_comp + variable_comp`) contradicts the stated total CTC.
- **Enforcement**: Verification engine executes arithmetic comparison with float delta threshold; mismatches are flagged as high-risk `ARITHMETIC_INCONSISTENCY` findings.
