import re
import os
from typing import Dict, Any, Tuple
from pypdf import PdfReader

# Pre-compiled regular expressions for maximum OCR and entity parsing throughput
RE_NUMERIC_CLEAN = re.compile(r"[^\d.]")
RE_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
RE_CANDIDATE = re.compile(r"(?:Dear|Candidate Name|Offer to|Name)[: \t]+([A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+)+)")
RE_CANDIDATE_FALLBACK = re.compile(r"Dear[ \t]+([A-Za-z]+)")
RE_COMP_EXPLICIT = re.compile(r"(?:Company Name|Company|Employer|Organization)[: \t]+([A-Za-z0-9\s&]+)", re.IGNORECASE)
RE_COMP_CLEAN_INDIA = re.compile(r"\s+India.*$", re.IGNORECASE)
RE_COMP_INLINE = re.compile(r"(?:welcome to|offer from|on behalf of)[ \t]+([A-Z][A-Za-z0-9\s&]+(?:Technologies|Solutions|Corp|Inc|LLC|Pvt Ltd|Limited|Systems|Labs)?)", re.IGNORECASE)
RE_ROLE = re.compile(r"(?:position of|role of|Designation|Job Title)[:\s]+([A-Za-z0-9\s\-/]+?)(?:\.|\n|at|,|with)", re.IGNORECASE)
RE_CTC = re.compile(r"(?:Total Compensation|CTC|Cost to Company|Annual Salary|Annual Gross)[:\s]+(?:INR|Rs\.?|\$)?\s*([0-9,]+(?:\.[0-9]+)?(?:\s*LPA)?)", re.IGNORECASE)
RE_FIXED = re.compile(r"(?:Fixed Base|Fixed Component|Base Salary|Basic Pay)[:\s]+(?:INR|Rs\.?|\$)?\s*([0-9,]+(?:\.[0-9]+)?(?:\s*LPA)?)", re.IGNORECASE)
RE_VAR = re.compile(r"(?:Variable Pay|Performance Bonus|Variable Component|Bonus)[:\s]+(?:INR|Rs\.?|\$)?\s*([0-9,]+(?:\.[0-9]+)?(?:\s*LPA)?)", re.IGNORECASE)
RE_JOINING = re.compile(r"(?:Joining Date|Date of Joining|reporting date|start date)[:\s]+([A-Za-z0-9,/\-\s]{6,25})", re.IGNORECASE)
RE_OFFER_DATE = re.compile(r"(?:Date|Dated)[:\s]+([A-Za-z0-9,/\-\s]{6,25})", re.IGNORECASE)
RE_REF = re.compile(r"(?:Reference|Ref No|Offer ID|Ref)[:\s]+([A-Za-z0-9\-/_]+)", re.IGNORECASE)
RE_SIGNATORY = re.compile(r"(?:Sincerely|Regards|Authorized Signatory|HR Director)[\s,]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)")


def extract_text_from_file(file_path: str, mime_type: str) -> str:
    """Extract raw text from PDF or text-based files."""
    text = ""
    try:
        if mime_type == "application/pdf" or file_path.lower().endswith(".pdf"):
            reader = PdfReader(file_path)
            for page in reader.pages:
                extracted = page.extract_text()
                if extracted:
                    text += extracted + "\n"
        else:
            # Plain text or fallback
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
    except Exception as e:
        print(f"[OCR] Error extracting text from {file_path}: {e}")
        # Fallback reading raw content if possible
        try:
            with open(file_path, "rb") as f:
                raw = f.read()
                text = raw.decode("utf-8", errors="ignore")
        except Exception:
            text = ""
    return text.strip()


def parse_currency_amount(raw_val: str) -> float:
    """Converts raw string like 18,00,000 or 18 LPA or 1800000 into float."""
    clean = raw_val.replace(",", "").replace("$", "").replace("₹", "").replace("Rs.", "").strip()
    if "lpa" in clean.lower():
        num_str = RE_NUMERIC_CLEAN.sub("", clean)
        try:
            return float(num_str) * 100000.0
        except ValueError:
            return 0.0
    num_str = RE_NUMERIC_CLEAN.sub("", clean)
    try:
        return float(num_str)
    except ValueError:
        return 0.0


def extract_structured_fields(text: str) -> Tuple[Dict[str, Any], Dict[str, float]]:
    """
    Extracts structured offer fields using pre-compiled regex and domain heuristics.
    Returns (extracted_fields, confidence_scores).
    """
    fields: Dict[str, Any] = {
        "candidate_name": None,
        "company_name": None,
        "job_title": None,
        "ctc": 0.0,
        "fixed_comp": 0.0,
        "variable_comp": 0.0,
        "currency": "INR",
        "joining_date": None,
        "offer_date": None,
        "recruiter_email": None,
        "signatory": None,
        "reference_number": None,
    }
    confidence: Dict[str, float] = {k: 0.0 for k in fields.keys()}

    if not text:
        return fields, confidence

    # 1. Recruiter / Sender Email
    email_match = RE_EMAIL.search(text)
    if email_match:
        fields["recruiter_email"] = email_match.group(0).lower()
        confidence["recruiter_email"] = 0.95

    # 2. Candidate Name
    candidate_match = RE_CANDIDATE.search(text)
    if candidate_match:
        fields["candidate_name"] = candidate_match.group(1).strip()
        confidence["candidate_name"] = 0.90
    else:
        # Fallback candidate search
        c_alt = RE_CANDIDATE_FALLBACK.search(text)
        if c_alt:
            fields["candidate_name"] = c_alt.group(1).strip()
            confidence["candidate_name"] = 0.70

    # 3. Company Name
    comp_explicit = RE_COMP_EXPLICIT.search(text)
    if comp_explicit:
        c_cand = comp_explicit.group(1).split("\n")[0].strip()
        # Clean trailing descriptors like 'India'
        if c_cand:
            fields["company_name"] = RE_COMP_CLEAN_INDIA.sub("", c_cand).strip()
            confidence["company_name"] = 0.95

    if not fields["company_name"]:
        comp_match = RE_COMP_INLINE.search(text)
        if comp_match:
            comp_candidate = comp_match.group(1).strip()
            comp_candidate = re.split(r"[,.\n]", comp_candidate)[0].strip()
            if len(comp_candidate) > 2 and comp_candidate.lower() != "date":
                fields["company_name"] = comp_candidate
                confidence["company_name"] = 0.88

    if not fields["company_name"]:
        # Keyword based search
        for known in ["Google", "Microsoft", "Stripe", "Amazon", "Infosys", "TechCorp Global", "Acme Corporation", "Nexus Digital"]:
            if known.lower() in text.lower():
                fields["company_name"] = known
                confidence["company_name"] = 0.85
                break

    # 4. Job Title
    role_match = RE_ROLE.search(text)
    if role_match:
        fields["job_title"] = role_match.group(1).strip()
        confidence["job_title"] = 0.92
    else:
        for title in ["Senior Software Engineer", "Full Stack Developer", "Software Engineer", "Product Manager", "Data Scientist", "DevOps Engineer", "Frontend Engineer", "Backend Architect"]:
            if title.lower() in text.lower():
                fields["job_title"] = title
                confidence["job_title"] = 0.80
                break

    # 5. Compensation: CTC, Fixed, Variable
    ctc_match = RE_CTC.search(text)
    if ctc_match:
        fields["ctc"] = parse_currency_amount(ctc_match.group(1))
        confidence["ctc"] = 0.92
        if "$" in ctc_match.group(0):
            fields["currency"] = "USD"

    fixed_match = RE_FIXED.search(text)
    if fixed_match:
        fields["fixed_comp"] = parse_currency_amount(fixed_match.group(1))
        confidence["fixed_comp"] = 0.90

    var_match = RE_VAR.search(text)
    if var_match:
        fields["variable_comp"] = parse_currency_amount(var_match.group(1))
        confidence["variable_comp"] = 0.88

    # If CTC was parsed but fixed wasn't, allocate default fixed if reasonable
    if fields["ctc"] > 0 and fields["fixed_comp"] == 0.0:
        if fields["variable_comp"] > 0 and fields["ctc"] >= fields["variable_comp"]:
            fields["fixed_comp"] = fields["ctc"] - fields["variable_comp"]
            confidence["fixed_comp"] = 0.75
        else:
            fields["fixed_comp"] = fields["ctc"]
            confidence["fixed_comp"] = 0.60

    # 6. Joining Date
    joining_match = RE_JOINING.search(text)
    if joining_match:
        fields["joining_date"] = joining_match.group(1).strip().rstrip(".,")
        confidence["joining_date"] = 0.85

    # 7. Offer Date
    date_match = RE_OFFER_DATE.search(text)
    if date_match:
        fields["offer_date"] = date_match.group(1).strip().rstrip(".,")
        confidence["offer_date"] = 0.80

    # 8. Reference Number
    ref_match = RE_REF.search(text)
    if ref_match:
        fields["reference_number"] = ref_match.group(1).strip()
        confidence["reference_number"] = 0.95

    # 9. Signatory
    sign_match = RE_SIGNATORY.search(text)
    if sign_match:
        fields["signatory"] = sign_match.group(1).strip()
        confidence["signatory"] = 0.85

    return fields, confidence
