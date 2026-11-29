import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AdminStats, FraudReport, OfferDetail, AuditLog } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { EvidenceTimeline } from '../components/EvidenceTimeline';
import { NotificationCenter } from '../components/NotificationCenter';
import {
  ShieldAlert, Activity, AlertTriangle, Scale, CheckCircle2,
  XCircle, FileText, Search, RefreshCw, Eye, Hash, Clock, ShieldCheck, SlidersHorizontal
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const displayName = user?.full_name || 'Marcus Vance';
  const displayEmail = user?.email || 'admin@offershield.io';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'MV';

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<FraudReport[]>([]);
  const [suspiciousOffers, setSuspiciousOffers] = useState<OfferDetail[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewFilter, setViewFilter] = useState<'ALL' | 'SUSPICIOUS' | 'INVESTIGATIONS' | 'AUDIT'>('ALL');

  // Decision Modal State
  const [selectedReport, setSelectedReport] = useState<FraudReport | null>(null);
  const [decision, setDecision] = useState<'CONFIRMED' | 'NOT_SUBSTANTIATED'>('CONFIRMED');
  const [rationale, setRationale] = useState<string>('');
  const [fraudType, setFraudType] = useState<string>('Counterfeit Offer Letter & Recruiter Impersonation');
  const [publicSummary, setPublicSummary] = useState<string>('');
  const [isDeciding, setIsDeciding] = useState<boolean>(false);
  const [decisionSuccess, setDecisionSuccess] = useState<string | null>(null);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [s, r, so, a] = await Promise.all([
        api.getAdminStats(),
        api.getFraudReports(),
        api.getSuspiciousOffers(),
        api.getAuditLogs(50)
      ]);
      setStats(s);
      setReports(r);
      setSuspiciousOffers(so);
      setAuditLogs(a);
    } catch (e) {
      console.error('[AdminDashboard] Error loading data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;

    setIsDeciding(true);
    setDecisionSuccess(null);

    try {
      const res = await api.recordInvestigationDecision(selectedReport.id, {
        decision,
        rationale,
        fraud_type: fraudType,
        public_summary: publicSummary || undefined,
        evidence_summary: `Administrative verification confirmed unauthorized recruitment identity usage.`
      });

      setDecisionSuccess(
        decision === 'CONFIRMED'
          ? `Case confirmed and published to Registry as Case ID: ${res.case_number}`
          : 'Case marked as Not Substantiated. Record closed.'
      );
      setSelectedReport(null);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to record investigation decision');
    } finally {
      setIsDeciding(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl card-terracotta flex items-center justify-center font-extrabold text-stone-950 text-sm shadow-xs">
            {initials}
          </div>
          <div>
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block">
              Governance Console &bull; {displayEmail}
            </span>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">{displayName}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-900 text-xs font-bold">
                {user?.role === 'admin' ? 'Compliance Administrator' : 'Platform Auditor'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <NotificationCenter />
          <button
            onClick={loadAdminData}
            className="px-4 py-2 rounded-full glass-pill text-xs font-bold text-stone-800 hover:bg-white flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-stone-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Metrics</span>
          </button>
        </div>
      </div>

      {/* Interactive Filter Pills Bar from Reference Mockup */}
      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <button
          onClick={() => setViewFilter('ALL')}
          className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
            viewFilter === 'ALL'
              ? 'bg-stone-950 text-white shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          Filter Data (Overview)
        </button>

        <button
          onClick={() => setViewFilter(viewFilter === 'SUSPICIOUS' ? 'ALL' : 'SUSPICIOUS')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            viewFilter === 'SUSPICIOUS'
              ? 'bg-rose-500/20 text-rose-950 border border-rose-500/30 font-black shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Flagged Documents ({suspiciousOffers.length})</span>
          {viewFilter === 'SUSPICIOUS' && <span className="text-rose-950">&times;</span>}
        </button>

        <button
          onClick={() => setViewFilter(viewFilter === 'INVESTIGATIONS' ? 'ALL' : 'INVESTIGATIONS')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            viewFilter === 'INVESTIGATIONS'
              ? 'card-canary font-black shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Investigations ({reports.length})</span>
          {viewFilter === 'INVESTIGATIONS' && <span className="text-stone-900">&times;</span>}
        </button>

        <button
          onClick={() => setViewFilter(viewFilter === 'AUDIT' ? 'ALL' : 'AUDIT')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            viewFilter === 'AUDIT'
              ? 'bg-[#ED8240] text-white shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Audit Ledger ({auditLogs.length})</span>
          {viewFilter === 'AUDIT' && <span className="text-white/80">&times;</span>}
        </button>

        <div className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-stone-600 cursor-pointer hover:bg-white shadow-xs">
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Aggregate Stats Row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <div className="p-4 rounded-2xl glass-panel">
            <span className="text-stone-500 text-[11px] font-bold block mb-1">Total Users</span>
            <span className="text-2xl font-black text-stone-900 font-mono">{stats.total_users}</span>
          </div>
          <div className="p-4 rounded-2xl glass-panel">
            <span className="text-stone-500 text-[11px] font-bold block mb-1">Total Offers</span>
            <span className="text-2xl font-black text-stone-900 font-mono">{stats.total_offers}</span>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
            <span className="text-rose-700 text-[11px] font-bold block mb-1">Suspicious Flags</span>
            <span className="text-2xl font-black text-rose-950 font-mono">{stats.suspicious_documents}</span>
          </div>
          <div className="p-4 rounded-2xl card-canary">
            <span className="text-stone-800 text-[11px] font-bold block mb-1">Duplicate Matches</span>
            <span className="text-2xl font-black text-stone-950 font-mono">{stats.exact_duplicates}</span>
          </div>
          <div className="p-4 rounded-2xl card-terracotta">
            <span className="text-stone-900 text-[11px] font-bold block mb-1">Pending Cases</span>
            <span className="text-2xl font-black text-stone-950 font-mono">{stats.pending_investigations}</span>
          </div>
          <div className="p-4 rounded-2xl glass-panel">
            <span className="text-emerald-700 text-[11px] font-bold block mb-1">Confirmed Fraud</span>
            <span className="text-2xl font-black text-emerald-900 font-mono">{stats.confirmed_fraud_cases}</span>
          </div>
        </div>
      )}

      {decisionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-950 font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{decisionSuccess}</span>
        </div>
      )}

      {/* Main Grid: Suspicious Documents & Fraud Investigations */}
      {(viewFilter === 'ALL' || viewFilter === 'SUSPICIOUS' || viewFilter === 'INVESTIGATIONS') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Suspicious Documents Queue */}
          {(viewFilter === 'ALL' || viewFilter === 'SUSPICIOUS') && (
            <div className="p-6 sm:p-7 rounded-3xl glass-panel space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  <h3 className="text-base font-black text-stone-900 tracking-tight">
                    Suspicious Documents Queue
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-950 text-xs font-mono font-bold">
                  {suspiciousOffers.length} Flagged
                </span>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed font-medium">
                Documents flagged due to domain spoofing, duplicate collision, or arithmetic breakdown.
              </p>

              {suspiciousOffers.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-stone-200 text-center text-xs text-stone-500 font-semibold">
                  Zero suspicious documents currently flagged.
                </div>
              ) : (
                <div className="space-y-3">
                  {suspiciousOffers.map((o) => (
                    <div key={o.id} className="p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-stone-400 transition-all space-y-2 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-black text-stone-950">{o.company_name}</h4>
                          <p className="text-xs text-stone-500 font-medium">{o.job_title} &bull; Recruiter: {o.recruiter_email || 'N/A'}</p>
                        </div>
                        <VerificationBadge status={o.status} size="sm" />
                      </div>
                      {o.verification_report?.summary && (
                        <p className="text-xs text-stone-700 bg-[#F8F5EE] p-3 rounded-xl border border-stone-200 font-medium leading-relaxed">
                          {o.verification_report.summary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Fraud Investigation Hub */}
          {(viewFilter === 'ALL' || viewFilter === 'INVESTIGATIONS') && (
            <div className="p-6 sm:p-7 rounded-3xl glass-panel space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-purple-700" />
                  <h3 className="text-base font-black text-stone-900 tracking-tight">
                    Fraud Incident Investigations
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-950 text-xs font-mono font-bold">
                  {reports.length} Reports
                </span>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed font-medium">
                Review submitted allegations. Only approved decisions enter the public Confirmed Fraud Registry.
              </p>

              {reports.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-stone-200 text-center text-xs text-stone-500 font-semibold">
                  No reports pending investigation.
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((r) => {
                    const isConfirmed = r.status === 'CONFIRMED';
                    return (
                      <div key={r.id} className="p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-stone-400 transition-all space-y-2.5 shadow-xs">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-black text-stone-950">{r.reported_company}</h4>
                            <span className="text-xs text-stone-500">Recruiter: {r.reported_recruiter_email || 'Unspecified'}</span>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isConfirmed ? 'bg-emerald-500/15 text-emerald-950 border border-emerald-500/30' :
                            r.status === 'NOT_SUBSTANTIATED' ? 'bg-stone-100 text-stone-600 border border-stone-200' :
                            'bg-amber-500/15 text-amber-950 border border-amber-500/30'
                          }`}>
                            {r.status}
                          </span>
                        </div>

                        <p className="text-xs text-stone-700 leading-relaxed bg-[#F8F5EE] p-3 rounded-xl border border-stone-200">
                          &ldquo;{r.incident_description}&rdquo;
                        </p>

                        {r.confirmed_record ? (
                          <div className="text-xs text-emerald-800 font-mono flex items-center gap-1.5 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Registered Case: <strong>{r.confirmed_record.case_number}</strong></span>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedReport(r);
                              setPublicSummary(`Confirmed recruitment fraud involving ${r.reported_company}.`);
                            }}
                            className="px-4 py-2 rounded-full card-canary font-black text-xs text-stone-950 transition-all hover:brightness-105 active:scale-95 shadow-xs"
                          >
                            Record Investigation Decision
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Decision Recorder Drawer / Modal */}
      {selectedReport && (
        <div className="p-6 sm:p-7 rounded-3xl glass-panel-elevated space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-purple-700" />
              <h4 className="text-base font-black text-stone-900">
                Official Investigation Decision for &ldquo;{selectedReport.reported_company}&rdquo;
              </h4>
            </div>
            <button onClick={() => setSelectedReport(null)} className="px-3 py-1 rounded-full text-xs font-bold text-stone-500 hover:text-stone-900 hover:bg-stone-100">
              Cancel &times;
            </button>
          </div>

          <form onSubmit={handleRecordDecision} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-stone-700 font-bold mb-1">Decision Outcome</label>
                <select
                  value={decision}
                  onChange={(e: any) => setDecision(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 font-bold focus:outline-none focus:border-[#ED8240]"
                >
                  <option value="CONFIRMED">CONFIRMED (Publish to Registry)</option>
                  <option value="NOT_SUBSTANTIATED">NOT_SUBSTANTIATED (Close Case)</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-700 font-bold mb-1">Classification Category</label>
                <input
                  type="text"
                  value={fraudType}
                  onChange={(e) => setFraudType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
                />
              </div>
            </div>

            <div>
              <label className="block text-stone-700 font-bold mb-1">Formal Investigative Rationale</label>
              <textarea
                required
                rows={2}
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                placeholder="Detail the evidence, domain verification, and confirmation steps conducted..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
              />
            </div>

            <div>
              <label className="block text-stone-700 font-bold mb-1">Public Registry Summary</label>
              <textarea
                rows={2}
                value={publicSummary}
                onChange={(e) => setPublicSummary(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200/80">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-stone-500 hover:text-stone-900 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isDeciding}
                className="px-6 py-2.5 rounded-full card-canary font-black text-xs text-stone-950 transition-all hover:brightness-105 active:scale-95 disabled:opacity-50 shadow-xs"
              >
                {isDeciding ? 'Publishing Decision...' : 'Commit & Publish Decision'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Audit Log Table */}
      {(viewFilter === 'ALL' || viewFilter === 'AUDIT') && (
        <div className="p-6 sm:p-7 rounded-3xl glass-panel space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-700" />
              <h3 className="text-base font-black text-stone-900 tracking-tight">
                Immutable Platform Audit Trail
              </h3>
            </div>
            <span className="text-xs font-mono font-bold text-stone-500">Append-Only Cryptographic Ledger</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-[#F8F5EE] text-stone-800 font-bold border-b border-stone-200">
                <tr>
                  <th className="py-3 px-3.5 rounded-l-xl">Timestamp</th>
                  <th className="py-3 px-3.5">Action</th>
                  <th className="py-3 px-3.5">Resource</th>
                  <th className="py-3 px-3.5 rounded-r-xl">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {auditLogs.slice(0, 15).map((log) => (
                  <tr key={log.id} className="hover:bg-white/80 transition-colors">
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-stone-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-emerald-800 font-bold whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-stone-800 font-semibold">
                      {log.resource_type}:{log.resource_id.slice(0, 8)}
                    </td>
                    <td className="py-2.5 px-3.5 text-stone-700 truncate max-w-xs sm:max-w-md font-medium">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};
