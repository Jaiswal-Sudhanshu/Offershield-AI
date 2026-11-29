import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, AlertTriangle, Lock, Eye, EyeOff, Hash, CheckCircle2,
  FileText, Building2, Check, ArrowRight, RefreshCw, XCircle
} from 'lucide-react';

interface PreviewProps {
  onOpenSpecs?: () => void;
}

export const OfferVerificationPreview: React.FC<PreviewProps> = ({ onOpenSpecs }) => {
  const [scenario, setScenario] = useState<'genuine' | 'suspicious'>('genuine');
  const [consentGranted, setConsentGranted] = useState<boolean>(true);

  return (
    <div className="w-full bg-white rounded-3xl border border-stone-200/90 shadow-lg overflow-hidden text-left">
      
      {/* Top Header Bar with Scenario Switcher */}
      <div className="bg-stone-50/90 px-5 sm:px-7 py-4 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#EEF844] border border-black/10 flex items-center justify-center text-stone-900 shadow-xs">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-stone-900 font-mono tracking-tight">
                {scenario === 'genuine' ? 'Offer_TechCorp_Staff_Eng.pdf' : 'Offer_Impersonated_Spoof.pdf'}
              </span>
              <span className="text-[10px] font-mono text-stone-500 bg-stone-200/70 px-1.5 py-0.5 rounded">
                1.4 MB
              </span>
            </div>
            <span className="text-[11px] text-stone-500 font-medium">
              Illustrative Live Verification Engine Preview
            </span>
          </div>
        </div>

        {/* Genuine vs Suspicious Interactive Toggle */}
        <div className="inline-flex items-center gap-1 bg-stone-200/70 p-1 rounded-full text-xs font-bold">
          <button
            type="button"
            onClick={() => setScenario('genuine')}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              scenario === 'genuine'
                ? 'bg-[#141416] text-[#EEF844] shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Genuine Offer
          </button>
          <button
            type="button"
            onClick={() => setScenario('suspicious')}
            className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
              scenario === 'suspicious'
                ? 'bg-[#e11d48] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Suspicious Spoof
          </button>
        </div>
      </div>

      {/* Main Verification Card Content */}
      <div className="p-5 sm:p-7 space-y-6">
        
        {/* Verification Status Banner */}
        {scenario === 'genuine' ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black">
                <Check className="w-5 h-5 stroke-[3]" />
              </div>
              <div>
                <span className="text-xs font-black uppercase text-emerald-900 tracking-wider font-mono">
                  VERIFIED GENUINE OFFER &bull; 94/100 TRUST SCORE
                </span>
                <p className="text-xs text-emerald-800 font-medium">
                  Authoritative corporate domain match, valid arithmetic CTC balance, and zero duplicate collisions.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded-full border border-emerald-300">
              TechCorp Global Inc.
            </span>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center font-black">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-black uppercase text-rose-900 tracking-wider font-mono">
                  FLAGGED SUSPICIOUS &bull; 28/100 TRUST SCORE
                </span>
                <p className="text-xs text-rose-800 font-medium">
                  Public webmail domain (@gmail.com) and arithmetic discrepancy detected between Base and Total CTC.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold bg-rose-100 text-rose-900 px-2.5 py-1 rounded-full border border-rose-300">
              High Risk Alert
            </span>
          </div>
        )}

        {/* 2-Column Grid: Left (Extracted Entity Details) & Right (Cryptographic Proofs & Privacy) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Column 1: OCR Extracted Offer Details */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-xs font-mono font-bold text-stone-500 uppercase">Extracted Metadata</span>
              <span className="text-[10px] font-mono text-stone-400">OCR Parser v2.4</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-stone-500">Document Type</span>
                <span className="font-bold text-stone-900">Employment Offer Letter</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-500">Designation</span>
                <span className="font-bold text-stone-900">Senior Staff Engineer</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-500">Company Entity</span>
                <span className="font-bold text-stone-900">
                  {scenario === 'genuine' ? 'TechCorp Global Inc.' : 'Unregistered Entity LLC'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-500">Recruiter Email</span>
                <span className={`font-mono font-bold ${
                  scenario === 'genuine' ? 'text-emerald-700' : 'text-rose-700 underline'
                }`}>
                  {scenario === 'genuine' ? 'hiring@techcorp.com' : 'techcorp.recruiter@gmail.com'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-500">DNS MX Verification</span>
                <span className={`font-bold inline-flex items-center gap-1 ${
                  scenario === 'genuine' ? 'text-emerald-700' : 'text-rose-700'
                }`}>
                  {scenario === 'genuine' ? '✓ Validated Google MX' : '⚠ Free Webmail Flagged'}
                </span>
              </div>
            </div>

            {/* SHA-256 Fingerprint */}
            <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-stone-500 flex items-center gap-1">
                  <Hash className="w-3 h-3" />
                  <span>SHA-256 Fingerprint</span>
                </span>
                <span className="text-[10px] text-emerald-700 font-bold">Collision Free</span>
              </div>
              <code className="block text-[11px] font-mono text-stone-800 break-all leading-tight select-all">
                {scenario === 'genuine'
                  ? 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
                  : '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4'}
              </code>
            </div>
          </div>

          {/* Column 2: Compensation Vault & Privacy Controls */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-xs font-mono font-bold text-stone-500 uppercase">Compensation Vault</span>
              <span className="text-[10px] font-mono text-stone-400">Field-Level Encryption</span>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-600 font-medium">Base Salary</span>
                <span className="font-mono font-bold text-xs text-stone-900">
                  {consentGranted ? '$165,000 / yr' : '•••••••• (Encrypted)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-600 font-medium">Variable Bonus</span>
                <span className="font-mono font-bold text-xs text-stone-900">
                  {consentGranted ? '$25,000 / yr' : '•••••••• (Encrypted)'}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-stone-200/70">
                <span className="text-xs font-bold text-stone-900">Total CTC</span>
                <span className="font-mono font-black text-sm text-stone-900">
                  {consentGranted ? '$190,000 / yr' : '•••••••• (Encrypted)'}
                </span>
              </div>

              {/* Arithmetic Audit Rule Result */}
              <div className={`p-2 rounded-xl text-[11px] font-medium flex items-center gap-1.5 ${
                scenario === 'genuine'
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-rose-50 text-rose-800'
              }`}>
                {scenario === 'genuine' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Arithmetic Audit Passed: Base + Variable equals Total CTC.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>Arithmetic Discrepancy: Extracted sum differs from stated Total.</span>
                  </>
                )}
              </div>
            </div>

            {/* Interactive Consent Toggle Simulation */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-stone-100/80 border border-stone-200">
              <div className="flex items-center gap-2">
                {consentGranted ? (
                  <Eye className="w-4 h-4 text-emerald-600" />
                ) : (
                  <EyeOff className="w-4 h-4 text-rose-600" />
                )}
                <div>
                  <span className="text-xs font-bold text-stone-900 block leading-tight">
                    Candidate Consent
                  </span>
                  <span className="text-[10px] text-stone-500 font-medium">
                    {consentGranted ? 'Active Grant (Expires in 48h)' : 'HTTP 403 Forbidden Access'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setConsentGranted(!consentGranted)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  consentGranted
                    ? 'bg-stone-900 text-[#EEF844] hover:bg-black'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {consentGranted ? 'Revoke Access' : 'Grant Consent'}
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* Footer Navigation within Preview */}
      <div className="bg-stone-50/90 px-5 sm:px-7 py-3.5 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-stone-500 font-medium">
          <ShieldCheck className="w-4 h-4 text-[#ED8240]" />
          <span>Real-time verification powered by OfferShield Rule Engine.</span>
        </div>

        <div className="flex items-center gap-3">
          {onOpenSpecs && (
            <button
              type="button"
              onClick={onOpenSpecs}
              className="text-stone-700 hover:text-black font-bold underline underline-offset-4 cursor-pointer"
            >
              Read Verification Specs &rarr;
            </button>
          )}
          <Link
            to="/candidate"
            className="px-3.5 py-1 rounded-full bg-[#EEF844] hover:bg-[#E5EF3B] text-stone-950 font-black text-xs border border-black/10 transition-transform hover:scale-105"
          >
            Upload Real Document
          </Link>
        </div>
      </div>

    </div>
  );
};