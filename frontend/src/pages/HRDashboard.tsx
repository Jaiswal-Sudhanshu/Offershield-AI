import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { NotificationCenter } from '../components/NotificationCenter';
import { ConsentRequest, ConsentAccessData } from '../types';
import {
  Briefcase, Send, Lock, Unlock, AlertTriangle, ShieldCheck,
  CheckCircle2, XCircle, Search, RefreshCw, Eye, Sparkles, Building2, SlidersHorizontal
} from 'lucide-react';

export const HRDashboard: React.FC = () => {
  const { user } = useAuth();
  const displayName = user?.full_name || 'Priya Sharma';
  const displayCompany = user?.company_name || 'TechCorp Global';
  const displayEmail = user?.email || 'hr@techcorp.com';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'PS';

  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'GRANTED' | 'PENDING' | 'REVOKED'>('ALL');

  // New Request Form State
  const [candidateEmail, setCandidateEmail] = useState<string>('candidate@offershield.io');
  const [candidateId, setCandidateId] = useState<string>('');
  const [offerId, setOfferId] = useState<string>('');
  const [purpose, setPurpose] = useState<string>('Pre-employment verification and compensation benchmark');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formMsg, setFormMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Decrypted Data Modal / View
  const [accessedData, setAccessedData] = useState<ConsentAccessData | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [viewingConsentId, setViewingConsentId] = useState<string | null>(null);

  const loadHRData = async () => {
    setLoading(true);
    try {
      const list = await api.getHRConsentRequests();
      setRequests(list);
    } catch (e) {
      console.error('[HRDashboard] Error loading requests', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHRData();
  }, []);

  const handleRequestConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormMsg(null);

    try {
      let cId = candidateId;
      let oId = offerId;

      if (!cId || !oId) {
        if (requests.length > 0) {
          cId = requests[0].candidate_id;
          oId = requests[0].offer_id;
        } else {
          setFormMsg({ type: 'error', text: 'Please specify candidate and offer IDs.' });
          setIsSubmitting(false);
          return;
        }
      }

      const res = await api.createConsentRequest({
        candidate_id: cId,
        offer_id: oId,
        purpose,
        requested_fields: ['ctc', 'fixed_comp', 'variable_comp', 'joining_date']
      });

      setFormMsg({ type: 'success', text: `Consent request submitted successfully! (ID: ${res.id.slice(0, 8)}...)` });
      setRequests([res, ...requests]);
    } catch (err: any) {
      setFormMsg({ type: 'error', text: err.message || 'Failed to submit consent request' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAccessCompensation = async (consentId: string) => {
    setViewingConsentId(consentId);
    setAccessedData(null);
    setAccessError(null);

    try {
      const data = await api.accessCompensation(consentId);
      setAccessedData(data);
    } catch (err: any) {
      setAccessError(err.message || 'Access Denied: Inactive or revoked consent');
    }
  };

  const activeGrants = requests.filter((r) => r.status === 'GRANTED');
  const pendingRequests = requests.filter((r) => r.status === 'PENDING');
  const revokedRequests = requests.filter((r) => r.status === 'REVOKED' || r.status === 'EXPIRED');

  const displayedRequests = requests.filter((r) => {
    if (activeFilter === 'GRANTED') return r.status === 'GRANTED';
    if (activeFilter === 'PENDING') return r.status === 'PENDING';
    if (activeFilter === 'REVOKED') return r.status === 'REVOKED' || r.status === 'EXPIRED';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl card-canary flex items-center justify-center font-extrabold text-stone-900 text-sm shadow-xs">
            {initials}
          </div>
          <div>
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block">Enterprise Portal &bull; {displayEmail}</span>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">{displayName}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 text-xs font-bold flex items-center gap-1">
                <Building2 className="w-3 h-3 text-emerald-600" />
                <span>{displayCompany}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <NotificationCenter />
          <button
            onClick={loadHRData}
            className="px-4 py-2 rounded-full glass-pill text-xs font-bold text-stone-800 hover:bg-white flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-stone-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Records</span>
          </button>
        </div>
      </div>

      {/* Interactive Filter Pills Bar from Reference Mockup */}
      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <button
          onClick={() => setActiveFilter('ALL')}
          className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
            activeFilter === 'ALL'
              ? 'bg-stone-950 text-white shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          Filter Data ({requests.length})
        </button>

        <button
          onClick={() => setActiveFilter(activeFilter === 'GRANTED' ? 'ALL' : 'GRANTED')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            activeFilter === 'GRANTED'
              ? 'card-canary font-black shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Active Grants ({activeGrants.length})</span>
          {activeFilter === 'GRANTED' && <span className="text-stone-900">&times;</span>}
        </button>

        <button
          onClick={() => setActiveFilter(activeFilter === 'PENDING' ? 'ALL' : 'PENDING')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            activeFilter === 'PENDING'
              ? 'bg-amber-500/20 text-amber-950 border border-amber-500/30 font-black shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Pending ({pendingRequests.length})</span>
          {activeFilter === 'PENDING' && <span className="text-amber-950">&times;</span>}
        </button>

        <button
          onClick={() => setActiveFilter(activeFilter === 'REVOKED' ? 'ALL' : 'REVOKED')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            activeFilter === 'REVOKED'
              ? 'bg-[#ED8240] text-white shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Revoked ({revokedRequests.length})</span>
          {activeFilter === 'REVOKED' && <span className="text-white/80">&times;</span>}
        </button>

        <div className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-stone-600 cursor-pointer hover:bg-white shadow-xs">
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Hero Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Card 1: Canary Yellow Performance Card */}
        <div className="p-6 rounded-3xl card-canary flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">
              Verification Intake
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-800 bg-black/5 px-2.5 py-0.5 rounded-full">
              Real-time
            </span>
          </div>

          <div>
            <span className="text-xs font-bold text-stone-700 uppercase tracking-wider block">Total Verification Requests</span>
            <span className="text-3xl font-black text-stone-950 font-mono tracking-tight mt-0.5 block">
              {requests.length} <span className="text-xs font-bold font-sans">Active Records</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-black/10">
            <div>
              <span className="text-[11px] font-bold text-stone-700 block">Active Grants</span>
              <span className="text-2xl font-black text-stone-950 font-mono">{activeGrants.length}</span>
            </div>
            <div className="border-l border-black/10 pl-3">
              <span className="text-[11px] font-bold text-stone-700 block">Pending Candidate</span>
              <span className="text-2xl font-black text-stone-950 font-mono">{pendingRequests.length}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Terracotta Sunset Gradient Card */}
        <div className="p-6 rounded-3xl card-terracotta flex flex-col justify-between space-y-4 text-stone-950">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-950/80 uppercase tracking-wider">
              Consent Governance
            </span>
            <div className="px-2.5 py-0.5 rounded-full bg-white/30 backdrop-blur-sm text-[11px] font-bold text-stone-950">
              Zero-Knowledge
            </div>
          </div>

          <div>
            <span className="text-3xl font-black font-mono tracking-tight text-stone-950 block">
              100% Audited
            </span>
            <span className="text-xs font-semibold text-stone-900/80">Every compensation access logs IP and timestamp</span>
          </div>

          <div className="pt-2 border-t border-black/10 flex items-center justify-between text-xs">
            <span className="font-bold">Revoked Access Blocks:</span>
            <span className="font-mono font-black text-sm">{revokedRequests.length}</span>
          </div>
        </div>

        {/* Card 3: Hiring Trust Health */}
        <div className="p-6 rounded-3xl glass-panel flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Employer Verification
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 text-[11px] font-bold">
              Domain Verified
            </span>
          </div>

          <div>
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block">Authorized Recruiter Email</span>
            <span className="text-base font-black font-mono text-stone-900 block mt-1">
              hr@techcorp.com
            </span>
            <p className="text-xs text-stone-600 mt-1 font-medium">
              Recruiter identity bound to registered domain DNS. Public webmail addresses are strictly flagged.
            </p>
          </div>

          <div className="pt-3 border-t border-stone-200/80 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-700">Security Invariant:</span>
            <span className="text-xs font-bold font-mono text-emerald-700">403 Block Active</span>
          </div>
        </div>

      </div>

      {/* Main Split: Left 2 Cols (Consents + Decrypted Viewer), Right 1 Col (Request Form) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Consent Records & Vault Access */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 sm:p-7 rounded-3xl glass-panel space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-[#ED8240]" />
                <h3 className="text-base font-black text-stone-900 tracking-tight">
                  Candidate Consent &amp; Compensation Records
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-stone-700 font-mono text-[11px] font-bold">
                Audited Access Only
              </span>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed font-medium">
              Compensation figures remain encrypted until candidate approval. Attempting to view revoked or pending records is immediately blocked by backend invariant enforcement.
            </p>

            {displayedRequests.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white border border-stone-200 text-center text-xs text-stone-500 font-semibold">
                No consent requests match the current filter.
              </div>
            ) : (
              <div className="space-y-3">
                {displayedRequests.map((r) => {
                  const isGranted = r.status === 'GRANTED';
                  const isRevoked = r.status === 'REVOKED';

                  return (
                    <div
                      key={r.id}
                      className="p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-stone-400 transition-all shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-base font-black text-stone-950 tracking-tight">
                              {r.candidate_name || 'Candidate Alex Rivera'}
                            </h4>
                            <span className="text-stone-300">&bull;</span>
                            <span className="text-xs text-stone-600 font-bold">
                              {r.company_name || 'TechCorp'} ({r.job_title || 'Software Engineer'})
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 mt-0.5 font-medium">
                            Purpose: <span className="font-semibold text-stone-800">&ldquo;{r.purpose}&rdquo;</span>
                          </p>
                        </div>

                        <span className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto ${
                          isGranted ? 'bg-emerald-500/15 text-emerald-950 border border-emerald-500/30' :
                          isRevoked ? 'bg-rose-500/15 text-rose-950 border border-rose-500/30' :
                          'bg-amber-500/15 text-amber-950 border border-amber-500/30'
                        }`}>
                          {isGranted && <Unlock className="w-3.5 h-3.5 text-emerald-600" />}
                          {isRevoked && <Lock className="w-3.5 h-3.5 text-rose-600" />}
                          <span>{r.status}</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-stone-200/80 text-xs">
                        <div className="text-stone-500 text-[11px] font-medium">
                          {r.permitted_fields && r.permitted_fields.length > 0 ? (
                            <span>Permitted fields: <strong className="text-emerald-700 font-mono font-bold">{r.permitted_fields.join(', ')}</strong></span>
                          ) : (
                            <span className="text-stone-400">Field decryption locked by candidate</span>
                          )}
                        </div>

                        <button
                          onClick={() => handleAccessCompensation(r.id)}
                          className="px-4 py-2 rounded-full card-canary font-black text-xs text-stone-950 transition-all flex items-center gap-1.5 hover:brightness-105 active:scale-95 shadow-xs"
                        >
                          <Eye className="w-3.5 h-3.5 text-stone-900" />
                          <span>View Compensation Data</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Decrypted Vault Inspector Modal/View */}
          {viewingConsentId && (
            <div className="p-6 sm:p-7 rounded-3xl glass-panel-elevated space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-base font-black text-stone-900">
                    Decrypted Compensation Audit Feed
                  </h4>
                </div>
                <button
                  onClick={() => setViewingConsentId(null)}
                  className="px-3 py-1 rounded-full text-xs font-bold text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                >
                  Close &times;
                </button>
              </div>

              {accessError ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-rose-700">
                    <XCircle className="w-4 h-4" />
                    <span>Access Denied by Invariant Enforcement (HTTP 403)</span>
                  </div>
                  <p className="font-semibold">{accessError}</p>
                  <p className="text-[11px] text-stone-500 font-mono mt-1">
                    Audit log event recorded in compliance ledger.
                  </p>
                </div>
              ) : accessedData ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-950 flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Cryptographic consent verified. Only candidate-permitted fields are decrypted below.</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    {accessedData.compensation_data.ctc && (
                      <div className="p-4 rounded-2xl bg-white border border-stone-200">
                        <span className="text-stone-500 text-[11px] font-bold block">Verified Total CTC</span>
                        <span className="text-xl font-black text-stone-950 font-mono mt-0.5 block">
                          ₹ {accessedData.compensation_data.ctc.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {accessedData.compensation_data.fixed_comp && (
                      <div className="p-4 rounded-2xl bg-white border border-stone-200">
                        <span className="text-stone-500 text-[11px] font-bold block">Fixed Base Component</span>
                        <span className="text-xl font-black text-stone-950 font-mono mt-0.5 block">
                          ₹ {accessedData.compensation_data.fixed_comp.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {accessedData.compensation_data.variable_comp && (
                      <div className="p-4 rounded-2xl bg-white border border-stone-200">
                        <span className="text-stone-500 text-[11px] font-bold block">Variable / Bonus</span>
                        <span className="text-xl font-black text-stone-950 font-mono mt-0.5 block">
                          ₹ {accessedData.compensation_data.variable_comp.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {accessedData.compensation_data.joining_date && (
                      <div className="p-4 rounded-2xl bg-white border border-stone-200">
                        <span className="text-stone-500 text-[11px] font-bold block">Official Joining Date</span>
                        <span className="text-sm font-black text-stone-950 mt-0.5 block">
                          {accessedData.compensation_data.joining_date}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Right Col: Initiate Consent Request Form */}
        <div className="space-y-6">
          <div className="p-6 sm:p-7 rounded-3xl glass-panel space-y-4">
            <div className="flex items-center gap-2">
              <Send className="w-5 h-5 text-[#ED8240]" />
              <h3 className="text-base font-black text-stone-900 tracking-tight">
                Request Candidate Verification
              </h3>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed font-medium">
              Submit a formal request to candidates to unlock verifiable compensation records.
            </p>

            {formMsg && (
              <div className={`p-3.5 rounded-2xl text-xs border ${
                formMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold' : 'bg-rose-50 border-rose-200 text-rose-900 font-bold'
              }`}>
                {formMsg.text}
              </div>
            )}

            <form onSubmit={handleRequestConsent} className="space-y-4 text-xs">
              <div>
                <label className="block text-stone-700 font-bold mb-1">Candidate Account Email</label>
                <input
                  type="email"
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-bold mb-1">Stated Business Purpose</label>
                <textarea
                  rows={2}
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-bold mb-2">Requested Data Scope</label>
                <div className="space-y-1.5 text-stone-700 font-semibold">
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-stone-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Annual CTC &amp; Salary Structure</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-stone-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Joining &amp; Issuance Dates</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-full card-canary font-black text-xs text-stone-950 transition-all flex items-center justify-center gap-2 hover:brightness-105 active:scale-95 disabled:opacity-50 shadow-xs"
              >
                <Send className="w-4 h-4 text-stone-900" />
                <span>Send Consent Request</span>
              </button>
            </form>
          </div>
        </div>
      </div>

    </div>
  );
};
