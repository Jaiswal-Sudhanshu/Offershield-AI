import {
  User, OfferDetail, ConsentRequest, ConfirmedFraudRecord,
  AdminStats, AuditLog, AppNotification, PlatformServicesResponse, FraudReport
} from '../types';

export const MOCK_USERS: Record<string, User> = {
  'candidate@offershield.io': {
    id: 'user-cand-01',
    email: 'candidate@offershield.io',
    full_name: 'Alex Rivera',
    role: 'candidate',
    company_name: null,
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA',
    bio: 'Senior Systems Architect evaluating new employment opportunities.',
    created_at: new Date().toISOString()
  },
  'hr@techcorp.com': {
    id: 'user-hr-01',
    email: 'hr@techcorp.com',
    full_name: 'Priya Sharma',
    role: 'hr',
    company_name: 'TechCorp Global',
    phone: '+1 (555) 987-6543',
    location: 'New York, NY',
    bio: 'Lead Talent Acquisition Partner at TechCorp Global.',
    created_at: new Date().toISOString()
  },
  'admin@offershield.io': {
    id: 'user-admin-01',
    email: 'admin@offershield.io',
    full_name: 'Marcus Vance',
    role: 'admin',
    company_name: 'OfferShield AI Trust & Safety',
    phone: '+1 (555) 456-7890',
    location: 'Washington, DC',
    bio: 'Principal Compliance Officer & Fraud Investigation Director.',
    created_at: new Date().toISOString()
  }
};

export const MOCK_OFFERS: OfferDetail[] = [
  {
    id: 'off-gen-01',
    candidate_id: 'user-cand-01',
    company_name: 'TechCorp Global Inc.',
    job_title: 'Senior Staff Engineer',
    status: 'VERIFIED_AGAINST_EVIDENCE',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    documents: [
      {
        id: 'doc-01',
        file_name: 'Offer_TechCorp_Staff_Eng.pdf',
        file_size: 1420500,
        mime_type: 'application/pdf',
        sha256_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString()
      }
    ],
    compensation: {
      id: 'comp-01',
      offer_id: 'off-gen-01',
      ctc: 190000,
      fixed_comp: 165000,
      variable_comp: 25000,
      currency: 'USD',
      is_verified: true,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    verification_report: {
      id: 'rep-01',
      overall_status: 'VERIFIED_AGAINST_EVIDENCE',
      summary: 'Deterministic offer verification passed. Official DNS MX record verified.',
      exact_duplicate_detected: false,
      similarity_score: 0.12,
      company_verified: true,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      findings: [
        {
          id: 'find-01',
          finding_type: 'CORP_DOMAIN_MATCH',
          severity: 'LOW',
          evidence: 'techcorp.com MX record',
          explanation: 'Recruiter domain matches official corporate DNS records.',
          detection_method: 'HEURISTIC_DNS',
          confidence: 1.0,
          created_at: new Date(Date.now() - 86400000 * 2).toISOString()
        },
        {
          id: 'find-02',
          finding_type: 'ARITHMETIC_CTC_BALANCE',
          severity: 'LOW',
          evidence: 'Fixed ($165k) + Variable ($25k) == Total ($190k)',
          explanation: 'Arithmetic salary components sum accurately to stated Total CTC.',
          detection_method: 'DETERMINISTIC_MATH',
          confidence: 1.0,
          created_at: new Date(Date.now() - 86400000 * 2).toISOString()
        }
      ]
    }
  },
  {
    id: 'off-susp-02',
    candidate_id: 'user-cand-01',
    company_name: 'Microsoft Corp (Purported)',
    job_title: 'Cloud Solutions Architect',
    status: 'SUSPICIOUS',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    documents: [
      {
        id: 'doc-02',
        file_name: 'Offer_Microsoft_Impersonated.pdf',
        file_size: 980200,
        mime_type: 'application/pdf',
        sha256_hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
        created_at: new Date(Date.now() - 86400000).toISOString()
      }
    ],
    compensation: {
      id: 'comp-02',
      offer_id: 'off-susp-02',
      ctc: 220000,
      fixed_comp: 180000,
      variable_comp: 30000,
      currency: 'USD',
      is_verified: false,
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    verification_report: {
      id: 'rep-02',
      overall_status: 'SUSPICIOUS',
      summary: 'Recruiter communication routed via free consumer email (@gmail.com) for enterprise brand.',
      exact_duplicate_detected: false,
      similarity_score: 0.45,
      company_verified: false,
      created_at: new Date(Date.now() - 86400000).toISOString(),
      findings: [
        {
          id: 'find-03',
          finding_type: 'FREE_WEBMAIL_SPOOF',
          severity: 'HIGH',
          evidence: 'msft.recruiter@gmail.com',
          explanation: 'Recruiter using free webmail service instead of verified microsoft.com domain.',
          detection_method: 'HEURISTIC_DNS',
          confidence: 0.99,
          created_at: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: 'find-04',
          finding_type: 'ARITHMETIC_MISMATCH',
          severity: 'MEDIUM',
          evidence: 'Fixed ($180k) + Variable ($30k) != Total ($220k)',
          explanation: 'Arithmetic discrepancy: Extracted breakdown sums to $210,000 but stated CTC is $220,000.',
          detection_method: 'DETERMINISTIC_MATH',
          confidence: 0.95,
          created_at: new Date(Date.now() - 86400000).toISOString()
        }
      ]
    }
  }
];

export const MOCK_CONSENT_REQUESTS: ConsentRequest[] = [
  {
    id: 'req-01',
    hr_id: 'user-hr-01',
    hr_name: 'Priya Sharma',
    hr_email: 'hr@techcorp.com',
    hr_company: 'TechCorp Global',
    candidate_id: 'user-cand-01',
    candidate_name: 'Alex Rivera',
    candidate_email: 'candidate@offershield.io',
    offer_id: 'off-gen-01',
    company_name: 'TechCorp Global Inc.',
    job_title: 'Senior Staff Engineer',
    purpose: 'Standard background compensation verification for Senior Staff Engineer role at TechCorp Global.',
    status: 'PENDING',
    requested_fields: ['total_ctc', 'base_salary', 'variable_bonus', 'joining_date'],
    permitted_fields: ['total_ctc', 'joining_date'],
    valid_until: new Date(Date.now() + 86400000 * 14).toISOString(),
    created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    updated_at: new Date().toISOString()
  }
];

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-01',
    user_id: 'user-cand-01',
    title: 'New Verification Consent Request',
    message: 'HR Priya Sharma (TechCorp Global) has requested verification access for your offer.',
    type: 'INFO',
    category: 'CONSENT',
    is_read: false,
    link: '/candidate',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 'notif-02',
    user_id: 'user-cand-01',
    title: 'Offer Analysis Complete',
    message: 'Offer_TechCorp_Staff_Eng.pdf verified with 94/100 Trust Score.',
    type: 'SUCCESS',
    category: 'VERIFICATION',
    is_read: false,
    link: '/candidate',
    created_at: new Date(Date.now() - 3600000 * 12).toISOString()
  },
  {
    id: 'notif-03',
    user_id: 'user-cand-01',
    title: 'Zero-Knowledge Vault Active',
    message: 'Compensation data is field-encrypted. Instant HTTP 403 revocation enabled.',
    type: 'WARNING',
    category: 'SECURITY',
    is_read: true,
    link: '/profile',
    created_at: new Date(Date.now() - 86400000).toISOString()
  }
];

export const MOCK_REGISTRY: ConfirmedFraudRecord[] = [
  {
    id: 'rec-01',
    case_number: 'OFF-FRD-2026-0001',
    entity_name: 'TechApex Hiring Consultancy',
    fraud_type: 'ADVANCE_FEE_SCAM',
    public_summary: 'Counterfeit appointment letters bearing forged Google logos used to solicit mandatory training equipment deposit fees.',
    evidence_summary: 'Bank transaction slips, fraudulent PDF offer letters, and non-existent corporate domain registration.',
    published_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    status: 'ACTIVE'
  },
  {
    id: 'rec-02',
    case_number: 'OFF-FRD-2026-0002',
    entity_name: 'Nexus Talent Solutions',
    fraud_type: 'RECRUITER_IMPERSONATION',
    public_summary: 'Fake HR agents claiming representation of Stripe sending altered compensation agreements via free Yahoo webmail.',
    evidence_summary: 'Header spoofing analysis, corporate DNS mismatch, and candidate email extortion transcripts.',
    published_at: new Date(Date.now() - 86400000 * 12).toISOString(),
    status: 'ACTIVE'
  }
];

export const MOCK_ADMIN_STATS: AdminStats = {
  total_users: 1420,
  total_candidates: 980,
  total_hr: 420,
  total_offers: 2840,
  total_documents: 3100,
  suspicious_documents: 142,
  exact_duplicates: 64,
  pending_investigations: 3,
  confirmed_fraud_cases: 2,
  total_audit_events: 18450
};

export const MOCK_FRAUD_REPORTS: FraudReport[] = [
  {
    id: 'rep-01',
    reporter_id: 'user-cand-01',
    reported_company: 'Apex Staffing LLC',
    reported_recruiter_email: 'apex.recruiter@gmail.com',
    incident_description: 'Solicited security deposit fees using forged Google branding.',
    status: 'UNDER_REVIEW',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date().toISOString(),
    evidence_files: []
  }
];

export const MOCK_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-01',
    action: 'USER_LOGIN',
    resource_type: 'user',
    resource_id: 'user-cand-01',
    details: 'Authenticated session for candidate@offershield.io',
    created_at: new Date().toISOString()
  },
  {
    id: 'log-02',
    action: 'OFFER_VERIFIED',
    resource_type: 'offer',
    resource_id: 'off-gen-01',
    details: 'Cryptographic SHA-256 analysis executed (Trust Score: 94)',
    created_at: new Date(Date.now() - 3600000).toISOString()
  }
];

export const MOCK_SERVICES: PlatformServicesResponse = {
  system_status: 'ALL_SYSTEMS_OPERATIONAL',
  overall_health: '99.99%',
  timestamp: new Date().toISOString(),
  services: [
    {
      id: 'svc-sha256',
      name: 'Deterministic Offer Verification Engine',
      status: 'OPERATIONAL',
      version: 'v2.4.1',
      protocol: 'SHA-256 Digest Collision Matcher',
      encryption: 'Binary Cryptographic Hash',
      sla: '99.99% Availability (< 50ms verification)',
      uptime: '100%',
      description: 'Performs cryptographic byte digests and cross-database collision detection to catch duplicate offers.'
    },
    {
      id: 'svc-vault',
      name: 'Zero-Knowledge Compensation Vault',
      status: 'OPERATIONAL',
      version: 'v3.1.0',
      protocol: 'Granular Scoped Field Grants',
      encryption: 'Field-Level AES-256-GCM',
      sla: 'Immediate HTTP 403 Revocation Lock',
      uptime: '99.98%',
      description: 'Ensures candidate salary details remain locked and private until explicitly granted with time limits.'
    },
    {
      id: 'svc-dns',
      name: 'Corporate DNS & Recruiter Resolver',
      status: 'OPERATIONAL',
      version: 'v1.8.0',
      protocol: 'Authoritative MX & SPF Check',
      encryption: 'DNSSEC Validated',
      sla: 'Zero False Positives on Corporate Domains',
      uptime: '100%',
      description: 'Resolves corporate domains against recruiter email addresses and auto-flags consumer webmail spoofing.'
    },
    {
      id: 'svc-registry',
      name: 'Confirmed Fraud Registry & Appeals',
      status: 'OPERATIONAL',
      version: 'v2.0.0',
      protocol: 'Due Process Investigation Workflow',
      encryption: 'Tamper-Evident Ledger',
      sla: 'Guaranteed Formal Legal Appeal SLA',
      uptime: '100%',
      description: 'Maintains an accountable public registry of confirmed fraud with official case IDs and appeal mechanisms.'
    },
    {
      id: 'svc-notif',
      name: 'Real-Time Notification Dispatcher',
      status: 'OPERATIONAL',
      version: 'v2.2.0',
      protocol: 'In-App Alerts & Webhook Delivery',
      encryption: 'TLS 1.3 Transport Encryption',
      sla: 'Sub-second Event Notification Delivery',
      uptime: '99.99%',
      description: 'Dispatches instant role-based alerts for consent requests, verification completions, and security warnings.'
    },
    {
      id: 'svc-audit',
      name: 'Tamper-Evident Audit Trail Service',
      status: 'OPERATIONAL',
      version: 'v1.5.0',
      protocol: 'Append-Only Governance Ledger',
      encryption: 'Cryptographic Sequence Chaining',
      sla: '100% Immutable Event Audit Persistence',
      uptime: '100%',
      description: 'Records comprehensive, non-repudiable audit logs for all authentication, access, and revocation operations.'
    }
  ]
};
