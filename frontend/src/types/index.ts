export type UserRole = 'candidate' | 'hr' | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  company_name?: string | null;
  phone?: string | null;
  location?: string | null;
  bio?: string | null;
  created_at: string;
}

export interface PlatformServiceDetail {
  id: string;
  name: string;
  status: 'OPERATIONAL' | 'DEGRADED' | 'MAINTENANCE';
  version: string;
  protocol: string;
  encryption: string;
  sla: string;
  uptime: string;
  description: string;
}

export interface PlatformServicesResponse {
  system_status: string;
  overall_health: string;
  timestamp: string;
  services: PlatformServiceDetail[];
}

export type OfferStatus =
  | 'PROCESSING'
  | 'VERIFIED_AGAINST_EVIDENCE'
  | 'SUSPICIOUS'
  | 'MANUAL_REVIEW_REQUIRED'
  | 'UNABLE_TO_VERIFY';

export type FindingSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface VerificationFinding {
  id: string;
  finding_type: string;
  severity: FindingSeverity;
  evidence: string;
  explanation: string;
  detection_method: string;
  confidence: number;
  created_at: string;
}

export interface VerificationReport {
  id: string;
  overall_status: OfferStatus;
  summary?: string | null;
  exact_duplicate_detected: boolean;
  duplicate_matched_offer_id?: string | null;
  similarity_score: number;
  similarity_matched_offer_id?: string | null;
  company_verified: boolean;
  created_at: string;
  findings: VerificationFinding[];
}

export interface CompensationRecord {
  id: string;
  offer_id: string;
  ctc: number;
  fixed_comp: number;
  variable_comp: number;
  currency: string;
  is_verified: boolean;
  created_at: string;
}

export interface OfferDocument {
  id: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  sha256_hash: string;
  created_at: string;
}

export interface OfferDetail {
  id: string;
  candidate_id: string;
  company_name: string;
  company_domain?: string | null;
  job_title: string;
  candidate_name?: string | null;
  offer_date?: string | null;
  joining_date?: string | null;
  reference_number?: string | null;
  recruiter_email?: string | null;
  signatory?: string | null;
  status: OfferStatus;
  created_at: string;
  documents: OfferDocument[];
  compensation?: CompensationRecord | null;
  verification_report?: VerificationReport | null;
}

export type ConsentStatus = 'PENDING' | 'GRANTED' | 'REJECTED' | 'REVOKED' | 'EXPIRED';

export interface ConsentRequest {
  id: string;
  candidate_id: string;
  candidate_name?: string | null;
  candidate_email?: string | null;
  hr_id: string;
  hr_name?: string | null;
  hr_email?: string | null;
  hr_company?: string | null;
  offer_id: string;
  company_name?: string | null;
  job_title?: string | null;
  purpose: string;
  requested_fields: string[];
  permitted_fields?: string[] | null;
  status: ConsentStatus;
  valid_until?: string | null;
  revoked_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConsentAccessData {
  status: string;
  purpose: string;
  permitted_fields: string[];
  valid_until?: string | null;
  compensation_data: Record<string, any>;
}

export type FraudReportStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'EVIDENCE_REQUESTED'
  | 'DECISION_PENDING'
  | 'CONFIRMED'
  | 'NOT_SUBSTANTIATED';

export interface FraudEvidence {
  id: string;
  file_name: string;
  file_type: string;
  uploaded_at: string;
}

export interface InvestigationDecision {
  id: string;
  admin_id: string;
  decision: 'CONFIRMED' | 'NOT_SUBSTANTIATED';
  rationale: string;
  decision_date: string;
}

export interface ConfirmedFraudRecord {
  id: string;
  case_number: string;
  entity_name: string;
  fraud_type: string;
  public_summary: string;
  evidence_summary: string;
  status: 'ACTIVE' | 'APPEALED' | 'OVERTURNED';
  published_at: string;
}

export interface FraudReport {
  id: string;
  reporter_id: string;
  reporter_name?: string | null;
  reported_company: string;
  reported_recruiter_email?: string | null;
  incident_description: string;
  evidence_text?: string | null;
  status: FraudReportStatus;
  created_at: string;
  updated_at: string;
  evidence_files: FraudEvidence[];
  decision?: InvestigationDecision | null;
  confirmed_record?: ConfirmedFraudRecord | null;
}

export interface AuditLog {
  id: string;
  user_id?: string | null;
  action: string;
  resource_type: string;
  resource_id: string;
  details: string;
  ip_address?: string | null;
  created_at: string;
}

export interface AdminStats {
  total_users: number;
  total_candidates: number;
  total_hr: number;
  total_offers: number;
  total_documents: number;
  suspicious_documents: number;
  exact_duplicates: number;
  pending_investigations: number;
  confirmed_fraud_cases: number;
  total_audit_events: number;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  category: 'GENERAL' | 'VERIFICATION' | 'CONSENT' | 'FRAUD' | 'SECURITY';
  is_read: boolean;
  link?: string | null;
  created_at: string;
}
