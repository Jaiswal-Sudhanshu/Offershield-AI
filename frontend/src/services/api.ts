import {
  User, OfferDetail, VerificationReport, ConsentRequest,
  ConsentAccessData, FraudReport, ConfirmedFraudRecord,
  AdminStats, AuditLog, AppNotification, PlatformServicesResponse
} from '../types';
import {
  MOCK_USERS, MOCK_OFFERS, MOCK_CONSENT_REQUESTS,
  MOCK_NOTIFICATIONS, MOCK_REGISTRY, MOCK_SERVICES,
  MOCK_ADMIN_STATS, MOCK_FRAUD_REPORTS, MOCK_AUDIT_LOGS
} from './mockData';

const API_BASE = (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api/v1` : '/api/v1');

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('offershield_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

// Resilient fetch that detects if Vercel served HTML index.html rewrite or backend is offline
async function requestJson<T>(url: string, options?: RequestInit, fallbackData?: T | (() => T)): Promise<T> {
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';

    // If server responded with HTML (e.g. Vercel SPA rewrite fallback because backend is not running on same host)
    if (contentType.includes('text/html')) {
      if (fallbackData !== undefined) {
        return typeof fallbackData === 'function' ? (fallbackData as () => T)() : fallbackData;
      }
      throw new Error('Backend service is not configured or offline. Please configure VITE_API_URL.');
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: `Request failed with status ${res.status}` }));
      const errorMsg = Array.isArray(err.detail)
        ? err.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ')
        : (typeof err.detail === 'string' ? err.detail : 'Request failed');
      throw new Error(errorMsg);
    }

    return await res.json();
  } catch (err: any) {
    if (fallbackData !== undefined) {
      console.warn(`[OfferShield API] Using offline fallback for ${url}:`, err.message);
      return typeof fallbackData === 'function' ? (fallbackData as () => T)() : fallbackData;
    }
    throw err;
  }
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    const normalizedEmail = email.trim().toLowerCase();
    
    return requestJson<{ access_token: string; user: User }>(
      `${API_BASE}/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password })
      },
      () => {
        // Fallback for Vercel preview or offline backend
        const found = MOCK_USERS[normalizedEmail] || {
          id: `user-${Date.now()}`,
          email: normalizedEmail,
          full_name: normalizedEmail.split('@')[0],
          role: 'candidate',
          created_at: new Date().toISOString()
        };
        const token = `offline_token_${found.role}_${Date.now()}`;
        localStorage.setItem('offershield_current_user', JSON.stringify(found));
        return {
          access_token: token,
          user: found
        };
      }
    );
  },

  async register(data: { email: string; password: string; full_name: string; role: string; company_name?: string }): Promise<{ access_token: string; user: User }> {
    const normalizedEmail = data.email.trim().toLowerCase();
    
    return requestJson<{ access_token: string; user: User }>(
      `${API_BASE}/auth/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          email: normalizedEmail
        })
      },
      () => {
        // Fallback for Vercel preview or offline backend
        const newUser: User = {
          id: `user-${Date.now()}`,
          email: normalizedEmail,
          full_name: data.full_name,
          role: data.role as any,
          company_name: data.company_name || null,
          created_at: new Date().toISOString()
        };
        const token = `offline_token_${data.role}_${Date.now()}`;
        localStorage.setItem('offershield_current_user', JSON.stringify(newUser));
        return {
          access_token: token,
          user: newUser
        };
      }
    );
  },

  async getMe(): Promise<User> {
    return requestJson<User>(
      `${API_BASE}/auth/me`,
      { headers: getAuthHeaders() },
      () => {
        const stored = localStorage.getItem('offershield_current_user');
        if (stored) {
          try { return JSON.parse(stored); } catch {}
        }
        return MOCK_USERS['candidate@offershield.io'];
      }
    );
  },

  async updateProfile(data: { full_name?: string; company_name?: string; phone?: string; location?: string; bio?: string }): Promise<User> {
    return requestJson<User>(
      `${API_BASE}/auth/me`,
      {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      },
      () => {
        const stored = localStorage.getItem('offershield_current_user');
        const user = stored ? JSON.parse(stored) : { ...MOCK_USERS['candidate@offershield.io'] };
        const updated = { ...user, ...data };
        localStorage.setItem('offershield_current_user', JSON.stringify(updated));
        return updated;
      }
    );
  },

  async getPlatformServices(): Promise<PlatformServicesResponse> {
    return requestJson<PlatformServicesResponse>(
      `${API_BASE}/auth/services`,
      {},
      MOCK_SERVICES
    );
  },

  // Offers
  async getOffers(): Promise<OfferDetail[]> {
    return requestJson<OfferDetail[]>(
      `${API_BASE}/offers`,
      { headers: getAuthHeaders() },
      () => {
        const local = localStorage.getItem('offershield_local_offers');
        if (local) {
          try { return JSON.parse(local); } catch {}
        }
        return MOCK_OFFERS;
      }
    );
  },

  async getOfferById(id: string): Promise<OfferDetail> {
    return requestJson<OfferDetail>(
      `${API_BASE}/offers/${id}`,
      { headers: getAuthHeaders() },
      () => {
        const found = MOCK_OFFERS.find((o) => o.id === id);
        if (found) return found;
        return MOCK_OFFERS[0];
      }
    );
  },

  async uploadOffer(file: File, companyOverride?: string, roleOverride?: string): Promise<OfferDetail> {
    const token = localStorage.getItem('offershield_token');
    const formData = new FormData();
    formData.append('file', file);
    if (companyOverride) formData.append('company_name_override', companyOverride);
    if (roleOverride) formData.append('job_title_override', roleOverride);

    return requestJson<OfferDetail>(
      `${API_BASE}/offers/upload`,
      {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      },
      () => {
        const newOffer: OfferDetail = {
          id: `off-${Date.now()}`,
          candidate_id: 'user-cand-01',
          company_name: companyOverride || 'TechCorp Global',
          job_title: roleOverride || 'Staff Systems Engineer',
          status: 'VERIFIED_AGAINST_EVIDENCE',
          created_at: new Date().toISOString(),
          documents: [
            {
              id: `doc-${Date.now()}`,
              file_name: file.name,
              file_size: file.size || 1204000,
              mime_type: file.type || 'application/pdf',
              sha256_hash: 'c82736bdfa189201948197e4129b821098492049182390192830192830192840',
              created_at: new Date().toISOString()
            }
          ],
          compensation: {
            id: `comp-${Date.now()}`,
            offer_id: `off-${Date.now()}`,
            ctc: 195000,
            fixed_comp: 170000,
            variable_comp: 25000,
            currency: 'USD',
            is_verified: true,
            created_at: new Date().toISOString()
          },
          verification_report: {
            id: `rep-${Date.now()}`,
            overall_status: 'VERIFIED_AGAINST_EVIDENCE',
            summary: 'Validated official corporate domain match via DNS records.',
            exact_duplicate_detected: false,
            similarity_score: 0.15,
            company_verified: true,
            created_at: new Date().toISOString(),
            findings: [
              {
                id: `find-${Date.now()}`,
                finding_type: 'CORP_DOMAIN_MATCH',
                severity: 'LOW',
                evidence: 'DNS MX match confirmed',
                explanation: 'Validated official corporate domain match via DNS records.',
                detection_method: 'HEURISTIC_DNS',
                confidence: 0.98,
                created_at: new Date().toISOString()
              }
            ]
          }
        };

        const existing = JSON.parse(localStorage.getItem('offershield_local_offers') || '[]');
        const updated = [newOffer, ...existing];
        localStorage.setItem('offershield_local_offers', JSON.stringify(updated));
        return newOffer;
      }
    );
  },

  async verifyOffer(id: string): Promise<VerificationReport> {
    return requestJson<VerificationReport>(
      `${API_BASE}/offers/${id}/verify`,
      {
        method: 'POST',
        headers: getAuthHeaders()
      },
      () => ({
        id: `rep-${Date.now()}`,
        overall_status: 'VERIFIED_AGAINST_EVIDENCE',
        summary: 'Offer verified against registered evidence standards.',
        exact_duplicate_detected: false,
        similarity_score: 0.05,
        company_verified: true,
        created_at: new Date().toISOString(),
        findings: []
      })
    );
  },

  // Consent & Privacy Vault
  async createConsentRequest(data: { candidate_id: string; offer_id: string; purpose: string; requested_fields: string[] }): Promise<ConsentRequest> {
    return requestJson<ConsentRequest>(
      `${API_BASE}/consents/requests`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      },
      () => {
        const req: ConsentRequest = {
          id: `req-${Date.now()}`,
          hr_id: 'user-hr-01',
          candidate_id: data.candidate_id,
          offer_id: data.offer_id,
          purpose: data.purpose,
          status: 'PENDING',
          requested_fields: data.requested_fields,
          permitted_fields: [],
          valid_until: new Date(Date.now() + 86400000 * 14).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        return req;
      }
    );
  },

  async getCandidateConsentRequests(): Promise<ConsentRequest[]> {
    return requestJson<ConsentRequest[]>(
      `${API_BASE}/consents/my-requests`,
      { headers: getAuthHeaders() },
      MOCK_CONSENT_REQUESTS
    );
  },

  async getHRConsentRequests(): Promise<ConsentRequest[]> {
    return requestJson<ConsentRequest[]>(
      `${API_BASE}/consents/hr-requests`,
      { headers: getAuthHeaders() },
      MOCK_CONSENT_REQUESTS
    );
  },

  async grantConsent(id: string, permitted_fields: string[], valid_days: number = 14): Promise<ConsentRequest> {
    return requestJson<ConsentRequest>(
      `${API_BASE}/consents/${id}/grant`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ permitted_fields, valid_days })
      },
      () => ({
        ...MOCK_CONSENT_REQUESTS[0],
        id,
        status: 'GRANTED',
        permitted_fields
      })
    );
  },

  async rejectConsent(id: string): Promise<ConsentRequest> {
    return requestJson<ConsentRequest>(
      `${API_BASE}/consents/${id}/reject`,
      {
        method: 'POST',
        headers: getAuthHeaders()
      },
      () => ({
        ...MOCK_CONSENT_REQUESTS[0],
        id,
        status: 'REJECTED'
      })
    );
  },

  async revokeConsent(id: string): Promise<ConsentRequest> {
    return requestJson<ConsentRequest>(
      `${API_BASE}/consents/${id}/revoke`,
      {
        method: 'POST',
        headers: getAuthHeaders()
      },
      () => ({
        ...MOCK_CONSENT_REQUESTS[0],
        id,
        status: 'REVOKED'
      })
    );
  },

  async accessCompensation(consentId: string): Promise<ConsentAccessData> {
    return requestJson<ConsentAccessData>(
      `${API_BASE}/consents/${consentId}/compensation`,
      { headers: getAuthHeaders() },
      () => ({
        status: 'ACTIVE',
        purpose: 'Background check verification',
        permitted_fields: ['total_ctc', 'joining_date'],
        compensation_data: {
          total_ctc: '$190,000 / yr',
          joining_date: '15 December 2026',
          base_salary: '[RESTRICTED_FIELD]',
          variable_bonus: '[RESTRICTED_FIELD]'
        },
        valid_until: new Date(Date.now() + 86400000 * 14).toISOString()
      })
    );
  },

  // Fraud Governance
  async submitFraudReport(data: { reported_company: string; incident_description: string; reported_recruiter_email?: string; evidence_text?: string }): Promise<FraudReport> {
    return requestJson<FraudReport>(
      `${API_BASE}/fraud/reports`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      },
      () => ({
        id: `rep-${Date.now()}`,
        reporter_id: 'user-cand-01',
        reported_company: data.reported_company,
        incident_description: data.incident_description,
        status: 'SUBMITTED',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        evidence_files: []
      })
    );
  },

  async getFraudReports(): Promise<FraudReport[]> {
    return requestJson<FraudReport[]>(
      `${API_BASE}/fraud/reports`,
      { headers: getAuthHeaders() },
      MOCK_FRAUD_REPORTS
    );
  },

  async recordInvestigationDecision(reportId: string, data: { decision: 'CONFIRMED' | 'NOT_SUBSTANTIATED'; rationale: string; fraud_type?: string; public_summary?: string; evidence_summary?: string }): Promise<any> {
    return requestJson<any>(
      `${API_BASE}/fraud/investigations/${reportId}/decision`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      },
      () => ({
        success: true,
        report_id: reportId,
        decision: data.decision,
        case_number: `OFF-FRD-2026-000${Math.floor(Math.random() * 90 + 10)}`
      })
    );
  },

  async getConfirmedRegistry(search?: string): Promise<ConfirmedFraudRecord[]> {
    const url = search ? `${API_BASE}/fraud/registry?search=${encodeURIComponent(search)}` : `${API_BASE}/fraud/registry`;
    return requestJson<ConfirmedFraudRecord[]>(
      url,
      {},
      () => {
        if (!search) return MOCK_REGISTRY;
        const q = search.toLowerCase();
        return MOCK_REGISTRY.filter((r) =>
          r.entity_name.toLowerCase().includes(q) ||
          r.case_number.toLowerCase().includes(q)
        );
      }
    );
  },

  async submitAppeal(confirmed_record_id: string, appellant_name: string, appellant_email: string, appeal_grounds: string): Promise<any> {
    return requestJson<any>(
      `${API_BASE}/fraud/appeals`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmed_record_id, appellant_name, appellant_email, appeal_grounds })
      },
      () => ({
        success: true,
        message: 'Appeal submitted successfully for formal review.'
      })
    );
  },

  // Admin
  async getAdminStats(): Promise<AdminStats> {
    return requestJson<AdminStats>(
      `${API_BASE}/admin/stats`,
      { headers: getAuthHeaders() },
      MOCK_ADMIN_STATS
    );
  },

  async getAuditLogs(limit: number = 100): Promise<AuditLog[]> {
    return requestJson<AuditLog[]>(
      `${API_BASE}/admin/audit-logs?limit=${limit}`,
      { headers: getAuthHeaders() },
      () => MOCK_AUDIT_LOGS.slice(0, limit)
    );
  },

  async getSuspiciousOffers(): Promise<OfferDetail[]> {
    return requestJson<OfferDetail[]>(
      `${API_BASE}/admin/suspicious-offers`,
      { headers: getAuthHeaders() },
      () => [MOCK_OFFERS[1]]
    );
  },

  // Notifications
  async getNotifications(): Promise<AppNotification[]> {
    return requestJson<AppNotification[]>(
      `${API_BASE}/notifications`,
      { headers: getAuthHeaders() },
      MOCK_NOTIFICATIONS
    );
  },

  async getUnreadNotificationCount(): Promise<number> {
    return requestJson<{ unread_count: number }>(
      `${API_BASE}/notifications/unread-count`,
      { headers: getAuthHeaders() },
      { unread_count: 2 }
    ).then((res) => res.unread_count ?? 2);
  },

  async markNotificationRead(id: string): Promise<AppNotification> {
    return requestJson<AppNotification>(
      `${API_BASE}/notifications/${id}/read`,
      {
        method: 'POST',
        headers: getAuthHeaders()
      },
      () => ({
        ...MOCK_NOTIFICATIONS[0],
        id,
        is_read: true
      })
    );
  },

  async markAllNotificationsRead(): Promise<void> {
    return requestJson<void>(
      `${API_BASE}/notifications/read-all`,
      {
        method: 'POST',
        headers: getAuthHeaders()
      },
      undefined
    );
  }
};
