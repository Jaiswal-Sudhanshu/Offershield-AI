import React from 'react';
import { X, ShieldCheck, Lock, FileText, Scale, AlertCircle } from 'lucide-react';

export type GovernanceDocType = 'privacy' | 'terms' | 'disclosure';

interface Props {
  isOpen: boolean;
  type: GovernanceDocType;
  onClose: () => void;
  onSwitchType?: (type: GovernanceDocType) => void;
}

export const GovernanceModal: React.FC<Props> = ({ isOpen, type, onClose, onSwitchType }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-md">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl glass-panel-elevated relative text-stone-900 overflow-hidden shadow-2xl">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-stone-200/80 flex items-center justify-between shrink-0 bg-white/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl card-canary flex items-center justify-center text-stone-950 font-black shadow-xs">
              {type === 'privacy' && <Lock className="w-5 h-5" />}
              {type === 'terms' && <FileText className="w-5 h-5" />}
              {type === 'disclosure' && <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-lg font-black text-stone-900 tracking-tight">
                {type === 'privacy' && 'Zero-Knowledge Privacy Policy'}
                {type === 'terms' && 'Platform Terms of Service'}
                {type === 'disclosure' && 'Responsible Vulnerability Disclosure'}
              </h3>
              <p className="text-xs text-stone-500 font-medium">
                OfferShield AI Governance &amp; Regulatory Compliance
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Pills */}
        <div className="px-6 py-3 bg-[#F8F5EE] border-b border-stone-200/60 flex items-center gap-2 text-xs shrink-0">
          <button
            onClick={() => onSwitchType && onSwitchType('privacy')}
            className={`px-3 py-1 rounded-full font-bold transition-all ${
              type === 'privacy'
                ? 'bg-stone-950 text-white shadow-xs'
                : 'glass-pill text-stone-600 hover:text-stone-900'
            }`}
          >
            Privacy Policy
          </button>
          <button
            onClick={() => onSwitchType && onSwitchType('terms')}
            className={`px-3 py-1 rounded-full font-bold transition-all ${
              type === 'terms'
                ? 'bg-stone-950 text-white shadow-xs'
                : 'glass-pill text-stone-600 hover:text-stone-900'
            }`}
          >
            Terms of Service
          </button>
          <button
            onClick={() => onSwitchType && onSwitchType('disclosure')}
            className={`px-3 py-1 rounded-full font-bold transition-all ${
              type === 'disclosure'
                ? 'bg-stone-950 text-white shadow-xs'
                : 'glass-pill text-stone-600 hover:text-stone-900'
            }`}
          >
            Responsible Disclosure
          </button>
        </div>

        {/* Document Body */}
        <div className="p-6 sm:p-7 overflow-y-auto space-y-6 text-xs sm:text-sm text-stone-700 leading-relaxed font-normal">
          {type === 'privacy' && (
            <>
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-950 font-semibold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Zero-Knowledge Principle: Compensation numbers are strictly masked until explicit candidate consent is granted.</span>
              </div>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">1. Scoped Compensation Vault</h4>
                <p>
                  Employment offer compensation records (including total cost to company, fixed components, and variable performance bonuses) are encrypted at rest. Prospective employers cannot view, scrape, or benchmark salary figures without an active, explicit consent grant approved by the candidate.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">2. Instant Revocation Invariant</h4>
                <p>
                  Candidates maintain unilateral and immediate revocation rights. When consent is revoked, our backend authorization layer immediately blocks all future access requests with an immutable <code>403 Forbidden</code> response and records the event in the append-only audit trail.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">3. Cryptographic Fingerprints &amp; Document Retention</h4>
                <p>
                  Uploaded document files are processed in isolated OCR execution sandboxes. OfferShield generates SHA-256 byte digests to prevent recycled duplicate letters. Candidates may request complete document deletion at any time, removing all associated files from storage.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">4. No Data Reselling</h4>
                <p>
                  OfferShield AI never sells, licenses, or aggregates candidate compensation figures for third-party commercial marketing or non-consensual industry indexing.
                </p>
              </section>
            </>
          )}

          {type === 'terms' && (
            <>
              <div className="p-3.5 rounded-2xl bg-[#EEF844]/25 border border-black/5 text-xs text-stone-950 font-semibold flex items-center gap-2">
                <Scale className="w-4 h-4 text-stone-900 shrink-0" />
                <span>Standard IT Verification: Rules-based evidence evaluation and fair hiring compliance.</span>
              </div>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">1. Document Integrity vs. Authenticity</h4>
                <p>
                  OfferShield provides automated, deterministic document intelligence (evaluating SHA-256 duplicate collisions, arithmetic CTC consistency, and recruiter corporate DNS). While our platform identifies risk anomalies, formal hiring and verification decisions remain the legal responsibility of participating employers.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">2. Prohibited Conduct</h4>
                <p>
                  Users may not upload forged offer letters, counterfeit documents, or letters obtained through unauthorized identity theft. Any intentional submission of fraudulent documentation may result in account termination and publication in the Confirmed Fraud Registry following administrative investigation.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">3. Fair Investigation &amp; Appeals Process</h4>
                <p>
                  Entities listed in the Confirmed Fraud Registry have the statutory right to file formal administrative appeals. Submitting substantiated corporate evidence triggers an expedited 14-day compliance review by our governance committee.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">4. Role-Based Access Control Compliance</h4>
                <p>
                  Users agree to access the platform strictly through their assigned role permissions (Candidate, HR Professional, or Compliance Administrator). Circumventing RBAC boundaries or accessing other users' confidential vaults is strictly prohibited.
                </p>
              </section>
            </>
          )}

          {type === 'disclosure' && (
            <>
              <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-950 font-semibold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0" />
                <span>Safe Harbor: We welcome independent vulnerability research conducted in good faith.</span>
              </div>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">1. Safe Harbor Policy</h4>
                <p>
                  If you discover a security vulnerability in OfferShield AI (such as authorization bypass, token manipulation, or cryptographic weaknesses), we will not pursue legal action against you provided you adhere to responsible disclosure guidelines and allow reasonable remediation time before public publication.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">2. Security Contact &amp; PGP Key</h4>
                <div className="p-3.5 rounded-2xl bg-white border border-stone-200 font-mono text-xs text-stone-900 space-y-1">
                  <div><strong>Email:</strong> security@offershield.io</div>
                  <div><strong>Response SLA:</strong> 48 hours triage guarantee</div>
                  <div className="text-[11px] text-stone-500 break-all">
                    <strong>PGP Fingerprint:</strong> 9E42 B8C1 40A8 F3D2 1109 7E63 C52B 8F10 A94D 71B2
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h4 className="font-extrabold text-stone-900 text-sm sm:text-base">3. Scope &amp; Target Systems</h4>
                <p>
                  In-scope targets include our REST API endpoints, JWT authentication flows, OCR sandboxing parsers, and zero-knowledge consent verification checks. Denial of Service (DoS/DDoS) and social engineering of platform operators are strictly out of scope.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white/70 border-t border-stone-200/80 flex items-center justify-between shrink-0">
          <span className="text-xs text-stone-500 font-mono font-medium">OfferShield Compliance &bull; Verifiable Standards</span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full card-canary font-black text-xs text-stone-950 shadow-xs hover:brightness-105 active:scale-95"
          >
            I Understand
          </button>
        </div>

      </div>
    </div>
  );
};
