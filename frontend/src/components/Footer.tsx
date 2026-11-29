import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock } from 'lucide-react';
import { GovernanceModal, GovernanceDocType } from './GovernanceModal';

export const Footer: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [docType, setDocType] = useState<GovernanceDocType>('privacy');

  const openDoc = (type: GovernanceDocType) => {
    setDocType(type);
    setModalOpen(true);
  };

  return (
    <footer className="border-t border-black/[0.06] bg-[#F3EFE6] text-[#6B6966] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          
          {/* Brand Info */}
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-[#EEF844] border border-black/10 flex items-center justify-center text-[#141416]">
                <Shield className="w-4 h-4 fill-[#141416]" />
              </div>
              <span className="font-extrabold text-[#141416] text-base">OfferShield AI</span>
            </div>
            <p className="text-[#6B6966] text-xs leading-relaxed max-w-sm mb-4">
              Deterministic recruitment verification, duplicate document intelligence, consent-based compensation privacy, and an accountable public fraud registry.
            </p>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#141416] bg-white border border-stone-200 px-3 py-1.5 rounded-full w-fit shadow-xs font-semibold">
              <Lock className="w-3.5 h-3.5 text-[#ED8240]" />
              <span>SHA-256 Fingerprints &bull; Zero-Knowledge Masking</span>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 className="font-bold text-[#141416] text-xs mb-3">Platform</h4>
            <ul className="space-y-2">
              <li><Link to="/#features" className="hover:text-[#141416] transition-colors">Offer Verification</Link></li>
              <li><Link to="/#features" className="hover:text-[#141416] transition-colors">Duplicate Detection</Link></li>
              <li><Link to="/#features" className="hover:text-[#141416] transition-colors">Compensation Vault</Link></li>
              <li><Link to="/registry" className="hover:text-[#141416] transition-colors">Confirmed Fraud Registry</Link></li>
            </ul>
          </div>

          {/* Audiences */}
          <div>
            <h4 className="font-bold text-[#141416] text-xs mb-3">Audiences</h4>
            <ul className="space-y-2">
              <li><Link to="/candidate" className="hover:text-[#141416] transition-colors">Candidates</Link></li>
              <li><Link to="/hr" className="hover:text-[#141416] transition-colors">HR Professionals</Link></li>
              <li><Link to="/admin" className="hover:text-[#141416] transition-colors">Platform Compliance</Link></li>
              <li><Link to="/#pricing" className="hover:text-[#141416] transition-colors">Pricing Plans</Link></li>
            </ul>
          </div>

          {/* Trust & Legal - All links now fully active */}
          <div>
            <h4 className="font-bold text-[#141416] text-xs mb-3">Governance</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/registry" className="hover:text-[#141416] transition-colors">
                  Investigation Appeals
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDoc('privacy')}
                  className="hover:text-[#141416] transition-colors text-left font-medium"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDoc('terms')}
                  className="hover:text-[#141416] transition-colors text-left font-medium"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDoc('disclosure')}
                  className="hover:text-[#141416] transition-colors text-left font-medium"
                >
                  Responsible Disclosure
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-black/[0.04] flex flex-col sm:flex-row items-center justify-between gap-4 text-[#8C8984]">
          <p>&copy; {new Date().getFullYear()} OfferShield AI. Built for recruitment trust &amp; privacy.</p>
          <div className="flex items-center gap-2 text-[#141416] text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#10b981]"></span>
            <span>Verification Engine Online</span>
          </div>
        </div>
      </div>

      {/* Interactive Governance Modal */}
      <GovernanceModal
        isOpen={modalOpen}
        type={docType}
        onClose={() => setModalOpen(false)}
        onSwitchType={(t) => setDocType(t)}
      />
    </footer>
  );
};
