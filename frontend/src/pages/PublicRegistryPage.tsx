import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ConfirmedFraudRecord } from '../types';
import { ShieldAlert, Search, Scale, FileText, CheckCircle2, AlertOctagon, X, Send, Sparkles, SlidersHorizontal } from 'lucide-react';

export const PublicRegistryPage: React.FC = () => {
  const [records, setRecords] = useState<ConfirmedFraudRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'APPEALED'>('ALL');

  // Appeal Modal State
  const [appealModalOpen, setAppealModalOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<ConfirmedFraudRecord | null>(null);
  const [appellantName, setAppellantName] = useState('');
  const [appellantEmail, setAppellantEmail] = useState('');
  const [appealGrounds, setAppealGrounds] = useState('');
  const [appealSubmitted, setAppealSubmitted] = useState(false);

  const loadRegistry = async (search?: string) => {
    setLoading(true);
    try {
      const data = await api.getConfirmedRegistry(search);
      setRecords(data);
    } catch (e) {
      console.error('[PublicRegistry] Error loading registry', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistry(searchTerm);
  }, [searchTerm]);

  const handleAppealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;

    try {
      await api.submitAppeal(selectedCase.id, appellantName, appellantEmail, appealGrounds);
      setAppealSubmitted(true);
      setTimeout(() => {
        setAppealModalOpen(false);
        setAppealSubmitted(false);
        setSelectedCase(null);
        loadRegistry();
      }, 2000);
    } catch (err: any) {
      alert(err.message || 'Failed to submit appeal');
    }
  };

  const activeCount = records.filter((r) => r.status === 'ACTIVE').length;
  const appealedCount = records.filter((r) => r.status === 'APPEALED').length;

  const displayedRecords = records.filter((r) => {
    if (statusFilter === 'ACTIVE') return r.status === 'ACTIVE';
    if (statusFilter === 'APPEALED') return r.status === 'APPEALED';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      
      {/* Top Banner */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-800 text-xs font-mono font-bold">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
          <span>Accountable Public Registry</span>
        </div>
        
        <h1 className="text-3xl sm:text-5xl font-black text-stone-900 tracking-tight">
          Confirmed Fraud Registry
        </h1>
        
        <p className="text-sm sm:text-base text-stone-600 leading-relaxed font-medium">
          Public directory of verified recruitment fraud incidents and recruiter impersonations. Unverified allegations are never published.
        </p>

        {/* Interactive Filter Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
              statusFilter === 'ALL'
                ? 'bg-stone-950 text-white shadow-xs'
                : 'glass-pill text-stone-800 hover:text-stone-950'
            }`}
          >
            Filter Data ({records.length})
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
            className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
              statusFilter === 'ACTIVE'
                ? 'bg-rose-500/20 text-rose-950 border border-rose-500/30 font-black shadow-xs'
                : 'glass-pill text-stone-800 hover:text-stone-950'
            }`}
          >
            <span>Confirmed Incidents ({activeCount})</span>
            {statusFilter === 'ACTIVE' && <span className="text-rose-950">&times;</span>}
          </button>

          <button
            onClick={() => setStatusFilter(statusFilter === 'APPEALED' ? 'ALL' : 'APPEALED')}
            className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
              statusFilter === 'APPEALED'
                ? 'bg-amber-500/20 text-amber-950 border border-amber-500/30 font-black shadow-xs'
                : 'glass-pill text-stone-800 hover:text-stone-950'
            }`}
          >
            <span>Active Appeals ({appealedCount})</span>
            {statusFilter === 'APPEALED' && <span className="text-amber-950">&times;</span>}
          </button>

          <div className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-stone-600 cursor-pointer hover:bg-white shadow-xs">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="max-w-xl mx-auto relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-4 top-3.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by company or agency name..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-stone-200 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240] shadow-sm font-medium"
        />
      </div>

      {/* Registry Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-stone-500 font-mono">
          Loading confirmed registry records...
        </div>
      ) : displayedRecords.length === 0 ? (
        <div className="p-12 rounded-3xl glass-panel text-center text-xs text-stone-500 space-y-2">
          <p className="text-sm font-bold text-stone-800">No records match the current criteria.</p>
          <p className="text-stone-500">Only verified investigation decisions are published in this registry.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayedRecords.map((r) => (
            <div
              key={r.id}
              className="p-6 sm:p-7 rounded-3xl glass-panel hover:bg-white transition-all space-y-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs text-rose-700 font-extrabold block mb-1">
                    {r.case_number}
                  </span>
                  <h3 className="text-lg font-black text-stone-950 tracking-tight">{r.entity_name}</h3>
                  <span className="text-xs text-[#ED8240] font-bold">{r.fraud_type}</span>
                </div>

                <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                  r.status === 'ACTIVE' ? 'bg-rose-500/15 text-rose-950 border border-rose-500/30' :
                  r.status === 'APPEALED' ? 'bg-amber-500/15 text-amber-950 border border-amber-500/30' :
                  'bg-stone-100 text-stone-700 border border-stone-200'
                }`}>
                  {r.status}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-stone-500 block text-[11px] mb-1 font-bold uppercase tracking-wider">
                    Incident Summary:
                  </span>
                  <p className="text-stone-800 leading-relaxed bg-[#F8F5EE] p-3 rounded-2xl border border-stone-200 font-medium">
                    {r.public_summary}
                  </p>
                </div>

                <div>
                  <span className="text-stone-500 block text-[11px] mb-1 font-bold uppercase tracking-wider">
                    Investigative Evidence:
                  </span>
                  <p className="text-stone-700 leading-relaxed bg-white p-3 rounded-2xl border border-stone-200 font-mono text-xs">
                    {r.evidence_summary}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-200/80 text-xs text-stone-500">
                <span className="font-medium">Published: {new Date(r.published_at).toLocaleDateString()}</span>
                <button
                  onClick={() => {
                    setSelectedCase(r);
                    setAppealModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-full glass-pill text-xs text-stone-800 hover:text-stone-950 flex items-center gap-1 font-bold transition-all shadow-xs"
                >
                  <Scale className="w-3.5 h-3.5 text-[#ED8240]" />
                  <span>File an Appeal</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Appeal Submission Modal */}
      {appealModalOpen && selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl glass-panel-elevated p-6 sm:p-7 relative text-stone-900">
            <button
              onClick={() => setAppealModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-700 shadow-xs">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-stone-900 tracking-tight">Lodge Official Appeal</h3>
                <p className="text-xs text-stone-500 font-mono font-bold">Case ID: {selectedCase.case_number}</p>
              </div>
            </div>

            {appealSubmitted ? (
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-950 text-center space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                <p className="font-bold text-sm">Appeal Lodged Successfully</p>
                <p className="text-xs text-stone-600 font-medium">An administrative compliance officer will review submitted evidence.</p>
              </div>
            ) : (
              <form onSubmit={handleAppealSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">Appellant Full Name</label>
                  <input
                    type="text"
                    required
                    value={appellantName}
                    onChange={(e) => setAppellantName(e.target.value)}
                    placeholder="Authorized Corporate Representative"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">Official Contact Email</label>
                  <input
                    type="email"
                    required
                    value={appellantEmail}
                    onChange={(e) => setAppellantEmail(e.target.value)}
                    placeholder="legal@corporate.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">Grounds for Appeal</label>
                  <textarea
                    required
                    rows={3}
                    value={appealGrounds}
                    onChange={(e) => setAppealGrounds(e.target.value)}
                    placeholder="Provide evidence demonstrating identity impersonation by third parties or documentation inaccuracies..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 font-medium focus:outline-none focus:border-[#ED8240]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200/80">
                  <button
                    type="button"
                    onClick={() => setAppealModalOpen(false)}
                    className="px-4 py-2 rounded-full text-xs font-bold text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full card-canary font-black text-xs text-stone-950 transition-all flex items-center gap-1.5 hover:brightness-105 active:scale-95 shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5 text-stone-900" />
                    <span>Submit Appeal</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
