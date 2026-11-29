import {
  User, OfferDetail, VerificationReport, ConsentRequest,
  ConsentAccessData, FraudReport, ConfirmedFraudRecord,
  AdminStats, AuditLog, AppNotification, PlatformServicesResponse
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api/v1` : '/api/v1');

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('offershield_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export const api = {
  // Auth
  async login(email: string, password: string):Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Authentication failed' }));
      throw new Error(err.detail || 'Login failed');
    }
    return res.json();
  },

  async register(data: { email: string; password: string; full_name: string; role: string; company_name?: string }): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Registration failed' }));
      throw new Error(err.detail || 'Registration failed');
    }
    return res.json();
  },

  async getMe(): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch user session');
    return res.json();
  },

  async updateProfile(data: { full_name?: string; company_name?: string; phone?: string; location?: string; bio?: string }): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to update profile');
    return res.json();
  },

  async getPlatformServices(): Promise<PlatformServicesResponse> {
    const res = await fetch(`${API_BASE}/auth/services`);
    if (!res.ok) throw new Error('Failed to fetch platform services status');
    return res.json();
  },

  // Offers
  async getOffers(): Promise<OfferDetail[]> {
    const res = await fetch(`${API_BASE}/offers`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to load offers');
    return res.json();
  },

  async getOfferById(id: string): Promise<OfferDetail> {
    const res = await fetch(`${API_BASE}/offers/${id}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch offer details');
    return res.json();
  },

  async uploadOffer(file: File, companyOverride?: string, roleOverride?: string): Promise<OfferDetail> {
    const token = localStorage.getItem('offershield_token');
    const formData = new FormData();
    formData.append('file', file);
    if (companyOverride) formData.append('company_name_override', companyOverride);
    if (roleOverride) formData.append('job_title_override', roleOverride);

    const res = await fetch(`${API_BASE}/offers/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(err.detail || 'Failed to upload and verify offer');
    }
    return res.json();
  },

  async verifyOffer(id: string): Promise<VerificationReport> {
    const res = await fetch(`${API_BASE}/offers/${id}/verify`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Verification failed');
    return res.json();
  },

  // Consent & Privacy Vault
  async createConsentRequest(data: { candidate_id: string; offer_id: string; purpose: string; requested_fields: string[] }): Promise<ConsentRequest> {
    const res = await fetch(`${API_BASE}/consents/requests`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to create consent request' }));
      throw new Error(err.detail || 'Consent request failed');
    }
    return res.json();
  },

  async getCandidateConsentRequests(): Promise<ConsentRequest[]> {
    const res = await fetch(`${API_BASE}/consents/my-requests`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch consent requests');
    return res.json();
  },

  async getHRConsentRequests(): Promise<ConsentRequest[]> {
    const res = await fetch(`${API_BASE}/consents/hr-requests`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch HR requests');
    return res.json();
  },

  async grantConsent(id: string, permitted_fields: string[], valid_days: number = 14): Promise<ConsentRequest> {
    const res = await fetch(`${API_BASE}/consents/${id}/grant`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ permitted_fields, valid_days })
    });
    if (!res.ok) throw new Error('Failed to grant consent');
    return res.json();
  },

  async rejectConsent(id: string): Promise<ConsentRequest> {
    const res = await fetch(`${API_BASE}/consents/${id}/reject`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to reject consent');
    return res.json();
  },

  async revokeConsent(id: string): Promise<ConsentRequest> {
    const res = await fetch(`${API_BASE}/consents/${id}/revoke`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to revoke consent');
    return res.json();
  },

  async accessCompensation(consentId: string): Promise<ConsentAccessData> {
    const res = await fetch(`${API_BASE}/consents/${consentId}/compensation`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Access denied' }));
      throw new Error(err.detail || 'Access denied');
    }
    return res.json();
  },

  // Fraud Governance
  async submitFraudReport(data: { reported_company: string; incident_description: string; reported_recruiter_email?: string; evidence_text?: string }): Promise<FraudReport> {
    const res = await fetch(`${API_BASE}/fraud/reports`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to submit report' }));
      throw new Error(err.detail || 'Submission failed');
    }
    return res.json();
  },

  async getFraudReports(): Promise<FraudReport[]> {
    const res = await fetch(`${API_BASE}/fraud/reports`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch fraud reports');
    return res.json();
  },

  async recordInvestigationDecision(reportId: string, data: { decision: 'CONFIRMED' | 'NOT_SUBSTANTIATED'; rationale: string; fraud_type?: string; public_summary?: string; evidence_summary?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/fraud/investigations/${reportId}/decision`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to record decision' }));
      throw new Error(err.detail || 'Decision recording failed');
    }
    return res.json();
  },

  async getConfirmedRegistry(search?: string): Promise<ConfirmedFraudRecord[]> {
    const url = search ? `${API_BASE}/fraud/registry?search=${encodeURIComponent(search)}` : `${API_BASE}/fraud/registry`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch fraud registry');
    return res.json();
  },

  async submitAppeal(confirmed_record_id: string, appellant_name: string, appellant_email: string, appeal_grounds: string): Promise<any> {
    const res = await fetch(`${API_BASE}/fraud/appeals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmed_record_id, appellant_name, appellant_email, appeal_grounds })
    });
    if (!res.ok) throw new Error('Failed to submit appeal');
    return res.json();
  },

  // Admin
  async getAdminStats(): Promise<AdminStats> {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to load admin metrics');
    return res.json();
  },

  async getAuditLogs(limit: number = 100): Promise<AuditLog[]> {
    const res = await fetch(`${API_BASE}/admin/audit-logs?limit=${limit}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to load audit logs');
    return res.json();
  },

  async getSuspiciousOffers(): Promise<OfferDetail[]> {
    const res = await fetch(`${API_BASE}/admin/suspicious-offers`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to load suspicious offers');
    return res.json();
  },

  // Notifications
  async getNotifications(): Promise<AppNotification[]> {
    const res = await fetch(`${API_BASE}/notifications`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to load notifications');
    return res.json();
  },

  async getUnreadNotificationCount(): Promise<number> {
    const res = await fetch(`${API_BASE}/notifications/unread-count`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) return 0;
    const data = await res.json();
    return data.unread_count || 0;
  },

  async markNotificationRead(id: string): Promise<AppNotification> {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to mark notification read');
    return res.json();
  },

  async markAllNotificationsRead(): Promise<void> {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to mark all read');
  }
};
