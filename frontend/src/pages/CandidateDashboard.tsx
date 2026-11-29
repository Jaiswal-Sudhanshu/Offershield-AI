import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { OfferDetail, ConsentRequest, FraudReport } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { EvidenceTimeline } from '../components/EvidenceTimeline';
import { UploadOfferModal } from '../components/UploadOfferModal';
import { ConsentModal } from '../components/ConsentModal';
import { ReportFraudModal } from '../components/ReportFraudModal';
import { NotificationCenter } from '../components/NotificationCenter';
import {
  FileText, UploadCloud, ShieldCheck, Lock, AlertTriangle,
  RefreshCw, ArrowUpRight, Hash, Sparkles, SlidersHorizontal, Search, Bell
} from 'lucide-react';

export const CandidateDashboard: React.FC = () => {
  const { user } = useAuth();
  const displayName = user?.full_name || 'Alex Rivera';
  const displayEmail = user?.email || 'candidate@offershield.io';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AR';

  const [offers, setOffers] = useState<OfferDetail[]>([]);
  const [consentRequests, setConsentRequests] = useState<ConsentRequest[]>([]);
  const [fraudReports, setFraudReports] = useState<FraudReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'VERIFIED' | 'SUSPICIOUS'>('ALL');

  // Modals & Drawers
  const [uploadModalOpen, setUploadModalOpen] = useState<boolean>(false);
  const [consentModalOpen, setConsentModalOpen] = useState<boolean>(false);
  const [selectedConsent, setSelectedConsent] = useState<ConsentRequest | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [selectedOffer, setSelectedOffer] = useState<OfferDetail | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [o, c, f] = await Promise.all([
        api.getOffers(),
        api.getCandidateConsentRequests(),
        api.getFraudReports()
      ]);
      setOffers(o);
      setConsentRequests(c);
      setFraudReports(f);
      if (o.length > 0 && !selectedOffer) {
        setSelectedOffer(o[0]);
      }
    } catch (e) {
      console.error('[CandidateDashboard] Error loading data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOfferUploaded = (newOffer: OfferDetail) => {
    setOffers([newOffer, ...offers]);
    setSelectedOffer(newOffer);
  };

  const pendingConsents = consentRequests.filter((c) => c.status === 'PENDING');
  const activeConsents = consentRequests.filter((c) => c.status === 'GRANTED');
  const verifiedCount = offers.filter((o) => o.status === 'VERIFIED_AGAINST_EVIDENCE').length;
  const suspiciousCount = offers.filter((o) => o.status === 'SUSPICIOUS' || o.status === 'MANUAL_REVIEW_REQUIRED').length;

  const displayedOffers = offers.filter((o) => {
    if (activeFilter === 'VERIFIED') return o.status === 'VERIFIED_AGAINST_EVIDENCE';
    if (activeFilter === 'SUSPICIOUS') return o.status === 'SUSPICIOUS' || o.status === 'MANUAL_REVIEW_REQUIRED';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Header - Editorial Layout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-200 border-2 border-stone-900/10 flex items-center justify-center font-extrabold text-stone-900 text-sm shadow-xs">
            {initials}
          </div>
          <div>
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block">Candidate Vault &bull; {displayEmail}</span>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">Hello, {displayName}</h1>
              <span className="text-base">✨</span>
            </div>
          </div>
        </div>

        {/* Action Triggers */}
        <div className="flex flex-wrap items-center gap-2">
          <NotificationCenter />

          <button
            onClick={() => setReportModalOpen(true)}
            className="px-4 py-2 rounded-full glass-pill text-xs font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors flex items-center gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            <span>Report Fraud</span>
          </button>
          
          <button
            onClick={() => setUploadModalOpen(true)}
            className="px-5 py-2 rounded-full card-canary font-black text-xs text-stone-950 transition-all flex items-center gap-1.5 hover:brightness-105 active:scale-95 shadow-sm"
          >
            <UploadCloud className="w-4 h-4 text-stone-900" />
            <span>Upload New Offer</span>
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
          Filter Data ({offers.length})
        </button>

        <button
          onClick={() => setActiveFilter(activeFilter === 'VERIFIED' ? 'ALL' : 'VERIFIED')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            activeFilter === 'VERIFIED'
              ? 'card-canary font-black shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Verified Offers ({verifiedCount})</span>
          {activeFilter === 'VERIFIED' && <span className="text-stone-900">&times;</span>}
        </button>

        <button
          onClick={() => setActiveFilter(activeFilter === 'SUSPICIOUS' ? 'ALL' : 'SUSPICIOUS')}
          className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
            activeFilter === 'SUSPICIOUS'
              ? 'bg-[#ED8240] text-white shadow-xs'
              : 'glass-pill text-stone-700 hover:text-stone-950'
          }`}
        >
          <span>Suspicious Flags ({suspiciousCount})</span>
          {activeFilter === 'SUSPICIOUS' && <span className="text-white/80">&times;</span>}
        </button>

        <div className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-stone-600 cursor-pointer hover:bg-white shadow-xs">
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* AI Suggestion Bubble Banner */}
      <div className="p-4 sm:p-5 rounded-3xl card-canary flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-black/10 flex items-center justify-center text-stone-950 shrink-0">
            <Sparkles className="w-5 h-5 text-stone-950" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-stone-950">AI Document Intelligence Suggestion</h4>
            <p className="text-xs sm:text-sm font-semibold text-stone-900 mt-0.5">
              Cross-reference recruiter domains against corporate DNS and verify CTC arithmetic consistency before signing.
            </p>
          </div>
        </div>
        <button
          onClick={() => setUploadModalOpen(true)}
          className="self-start sm:self-auto px-4 py-2 rounded-full bg-stone-950 text-white font-bold text-xs hover:bg-stone-800 transition-colors shrink-0"
        >
          Verify Offer &rarr;
        </button>
      </div>

      {/* Hero Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Card 1: Canary Yellow Card with Split Metrics */}
        <div className="p-6 rounded-3xl card-canary flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-1.5">
                <div className="w-6 h-6 rounded-full bg-stone-900 text-[10px] font-bold text-white flex items-center justify-center border border-white">TC</div>
                <div className="w-6 h-6 rounded-full bg-stone-700 text-[10px] font-bold text-white flex items-center justify-center border border-white">GO</div>
                <div className="w-6 h-6 rounded-full bg-stone-600 text-[10px] font-bold text-white flex items-center justify-center border border-white">AP</div>
              </div>
              <span className="text-xs font-bold text-stone-900">+{offers.length} Scanned</span>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-800 bg-black/5 px-2.5 py-0.5 rounded-full">
              Vault Active
            </span>
          </div>

          <div>
            <span className="text-xs font-bold text-stone-700 uppercase tracking-wider block">Candidate Integrity Hub</span>
            <h3 className="text-xl font-black text-stone-950 tracking-tight mt-0.5">
              Offer Letter Portfolio
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-black/10">
            <div>
              <span className="text-[11px] font-bold text-stone-700 block">Total Letters</span>
              <span className="text-2xl font-black text-stone-950 font-mono">{offers.length}</span>
            </div>
            <div className="border-l border-black/10 pl-3">
              <span className="text-[11px] font-bold text-stone-700 block">Integrity Score</span>
              <span className="text-2xl font-black text-stone-950 font-mono">
                {offers.length > 0 ? `${((verifiedCount / offers.length) * 100).toFixed(0)}%` : '100%'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Terracotta Sunset Gradient Card */}
        <div className="p-6 rounded-3xl card-terracotta flex flex-col justify-between space-y-4 text-stone-950">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-950/80 uppercase tracking-wider">
              Verification Cadence
            </span>
            <div className="px-2.5 py-0.5 rounded-full bg-white/30 backdrop-blur-sm text-[11px] font-bold text-stone-950">
              Q4 Activity
            </div>
          </div>

          <div>
            <span className="text-3xl font-black font-mono tracking-tight text-stone-950 block">
              19,440 <span className="text-xs font-bold font-sans">SHA hashes scanned</span>
            </span>
            <span className="text-xs font-semibold text-stone-900/80">98.4% deterministic confidence rating</span>
          </div>

          <div className="pt-2">
            <div className="flex items-end justify-between gap-1.5 h-16 pt-3">
              {[
                { label: 'Jan', h: '45%' },
                { label: 'Feb', h: '35%' },
                { label: 'Mar', h: '85%', highlighted: true },
                { label: 'Apr', h: '55%' },
                { label: 'May', h: '65%' },
                { label: 'Jun', h: '40%' },
                { label: 'Jul', h: '60%' }
              ].map((bar, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  {bar.highlighted && (
                    <span className="px-1.5 py-0.5 rounded-md card-canary text-[9px] font-black shadow-xs mb-0.5">
                      Peak
                    </span>
                  )}
                  <div
                    className={`w-full rounded-md transition-all ${
                      bar.highlighted ? 'bg-[#EEF844] shadow-xs' : 'bg-black/20 hover:bg-black/30'
                    }`}
                    style={{ height: bar.h }}
                  />
                  <span className="text-[10px] font-bold text-stone-900/70 font-mono">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Privacy & Active Consents */}
        <div className="p-6 rounded-3xl glass-panel flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Zero-Knowledge Privacy
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 text-[11px] font-bold">
              Protected
            </span>
          </div>

          <div>
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block">Incoming Access Requests</span>
            <span className="text-3xl font-black font-mono text-stone-900 block mt-1">
              {pendingConsents.length} <span className="text-xs font-sans text-amber-700 font-bold">Pending Review</span>
            </span>
            <p className="text-xs text-stone-600 mt-1 font-medium">
              {activeConsents.length} active consent grants with explicit field masking and instant 1-click revocation.
            </p>
          </div>

          <div className="pt-3 border-t border-stone-200/80 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-700">Audit Trail:</span>
            <span className="text-xs font-bold font-mono text-stone-900">100% Immutable</span>
          </div>
        </div>

      </div>

      {/* Main Grid: Filtered Offers List & Real-time Verification Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Uploaded Offers List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#ED8240]" />
              <h3 className="text-base font-black text-stone-900 tracking-tight">
                Employment Offer Documents
              </h3>
            </div>
            <button
              onClick={loadData}
              className="text-xs text-stone-500 hover:text-stone-900 flex items-center gap-1.5 font-bold glass-pill px-3 py-1.5 rounded-full"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Vault</span>
            </button>
          </div>

          {displayedOffers.length === 0 ? (
            <div className="p-10 rounded-3xl glass-panel text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto text-stone-400">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-stone-900">No offers match the current filter</h4>
                <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto font-medium">
                  {activeFilter !== 'ALL'
                    ? 'Switch filter to "All Offers" or upload an offer document to begin.'
                    : 'Upload an offer document (PDF, TXT, PNG) to initiate duplicate analysis and verification.'}
                </p>
              </div>
              <button
                onClick={() => {
                  if (activeFilter !== 'ALL') setActiveFilter('ALL');
                  else setUploadModalOpen(true);
                }}
                className="px-6 py-2.5 rounded-full card-canary font-black text-xs text-stone-950"
              >
                {activeFilter !== 'ALL' ? 'Reset Filter' : 'Upload First Offer'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedOffers.map((offer) => {
                const isSelected = selectedOffer?.id === offer.id;
                return (
                  <div
                    key={offer.id}
                    onClick={() => setSelectedOffer(offer)}
                    className={`p-5 rounded-3xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-white border-2 border-stone-950 shadow-md ring-2 ring-black/5'
                        : 'glass-panel hover:bg-white/90 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-black text-stone-950 tracking-tight">{offer.company_name}</h4>
                          <span className="text-stone-300">&bull;</span>
                          <span className="text-xs text-stone-600 font-bold">{offer.job_title}</span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5 font-medium">
                          Joining Date: <strong className="text-stone-800">{offer.joining_date || 'Not specified'}</strong>
                          {offer.reference_number && (
                            <span className="ml-2 font-mono text-[11px] text-stone-500">Ref: {offer.reference_number}</span>
                          )}
                        </p>
                      </div>

                      <VerificationBadge status={offer.status} />
                    </div>

                    <div className="flex items-center justify-between text-xs pt-3 border-t border-stone-200/80 text-stone-600">
                      <div>
                        <span>Compensation Vault: </span>
                        <strong className="text-stone-900 font-mono font-black text-sm">
                          {offer.compensation ? `₹ ${offer.compensation.ctc.toLocaleString()}` : 'Encrypted in Vault'}
                        </strong>
                      </div>
                      <span className="text-xs text-stone-950 flex items-center gap-1 font-bold">
                        <span>Inspect Evidence</span>
                        <ArrowUpRight className="w-4 h-4 text-[#ED8240]" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 1 Column: Selected Offer Verification Inspector Drawer */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#ED8240]" />
            <h3 className="text-base font-black text-stone-900 tracking-tight">
              Verification Findings Inspector
            </h3>
          </div>

          {selectedOffer ? (
            <div className="p-6 rounded-3xl glass-panel space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-base font-black text-stone-900">{selectedOffer.company_name}</h4>
                  <p className="text-xs text-stone-600 font-medium">{selectedOffer.job_title}</p>
                </div>
                <VerificationBadge status={selectedOffer.status} size="sm" />
              </div>

              {/* SHA-256 fingerprint */}
              {selectedOffer.documents.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200 text-[11px]">
                  <span className="text-stone-500 block mb-1 flex items-center gap-1 font-bold uppercase tracking-wider text-[10px]">
                    <Hash className="w-3.5 h-3.5 text-stone-700" />
                    <span>Cryptographic Digest (SHA-256):</span>
                  </span>
                  <p className="font-mono text-stone-900 break-all font-semibold leading-relaxed">
                    {selectedOffer.documents[0].sha256_hash}
                  </p>
                </div>
              )}

              {/* Summary note */}
              {selectedOffer.verification_report?.summary && (
                <div className="p-4 rounded-2xl bg-[#EEF844]/25 border border-black/5 text-xs text-stone-950 leading-relaxed font-semibold">
                  {selectedOffer.verification_report.summary}
                </div>
              )}

              {/* Findings Timeline */}
              <div>
                <h5 className="text-[11px] font-black text-stone-500 uppercase tracking-wider mb-2.5">
                  Verification Rules Fired:
                </h5>
                <EvidenceTimeline findings={selectedOffer.verification_report?.findings || []} />
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-3xl glass-panel text-center text-xs text-stone-500 font-medium">
              Select an offer from the list to inspect detailed findings, duplicate matches, and evidence.
            </div>
          )}
        </div>
      </div>

      {/* Consent Management & Privacy Vault */}
      <div className="p-6 sm:p-7 rounded-3xl glass-panel space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-700">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-stone-900 tracking-tight">Compensation Privacy Vault</h3>
              <p className="text-xs text-stone-500 font-medium">Candidate controls field access; employers cannot view figures without consent</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 text-xs font-mono font-bold self-start sm:self-auto">
            Zero-Knowledge Active
          </span>
        </div>

        {consentRequests.length === 0 ? (
          <div className="p-5 rounded-2xl bg-white border border-stone-200 text-center text-xs text-stone-500 font-semibold">
            No incoming consent access requests from HR professionals yet.
          </div>
        ) : (
          <div className="divide-y divide-stone-200/80">
            {consentRequests.map((req) => (
              <div key={req.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-stone-900 text-sm">{req.hr_name || 'HR Representative'}</span>
                    <span className="text-stone-500 font-medium">({req.hr_company || 'Employer'})</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      req.status === 'GRANTED' ? 'bg-emerald-500/15 text-emerald-950 border border-emerald-500/30' :
                      req.status === 'REVOKED' ? 'bg-rose-500/15 text-rose-950 border border-rose-500/30' :
                      'bg-amber-500/15 text-amber-950 border border-amber-500/30'
                    }`}>
                      {req.status}
                    </span>
                  </div>
                  <p className="text-stone-600 text-xs mt-1 font-medium">
                    Purpose: <span className="font-semibold text-stone-900">&ldquo;{req.purpose}&rdquo;</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedConsent(req);
                      setConsentModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-full glass-pill text-xs font-bold text-stone-900 hover:bg-white transition-all shadow-xs"
                  >
                    {req.status === 'GRANTED' ? 'Manage / Revoke' : 'Review Request'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <UploadOfferModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onSuccess={handleOfferUploaded}
      />

      <ConsentModal
        isOpen={consentModalOpen}
        consent={selectedConsent}
        onClose={() => setConsentModalOpen(false)}
        onUpdated={(updated) => {
          setConsentRequests(consentRequests.map((c) => (c.id === updated.id ? updated : c)));
        }}
      />

      <ReportFraudModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        onSuccess={(newReport) => setFraudReports([newReport, ...fraudReports])}
      />

    </div>
  );
};
