import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { OfferVerificationPreview } from '../components/OfferVerificationPreview';
import { GovernanceModal, GovernanceDocType } from '../components/GovernanceModal';
import {
  ShieldCheck, AlertTriangle, Lock, FileSearch, Copy, CheckCircle,
  Building, Users, ArrowRight, FileText, Scale, Eye, Activity,
  HelpCircle, Check, ShieldAlert, Sparkles, SlidersHorizontal, CheckCircle2
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { user, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>('monthly');
  const [govModalOpen, setGovModalOpen] = useState(false);
  const [govModalType, setGovModalType] = useState<GovernanceDocType>('privacy');

  const openGovDoc = (type: GovernanceDocType) => {
    setGovModalType(type);
    setGovModalOpen(true);
  };

  const handleQuickVerify = () => {
    if (user?.role === 'candidate') {
      navigate('/candidate');
    } else {
      switchDemoRole('candidate').then(() => navigate('/candidate'));
    }
  };

  return (
    <div className="space-y-24 pb-28 text-[#141416]">
      
      {/* 1. HERO SECTION */}
      <section className="relative pt-10 md:pt-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        
        {/* Top Header & Tagline */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-4">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[#141416] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#ED8240]"></span>
            <span>Recruitment Trust &amp; Offer Verification Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-[#141416] tracking-tight leading-[1.12]">
            Every Offer Deserves to <br className="hidden sm:inline" />
            <span className="text-[#141416]">Be Trusted.</span>
          </h1>

          <p className="text-sm sm:text-base text-[#6B6966] max-w-xl mx-auto leading-relaxed font-medium">
            Verify recruitment offers, protect compensation privacy, and detect duplicate letters through deterministic document intelligence.
          </p>

          <div className="pt-1">
            <button
              onClick={() => openGovDoc('privacy')}
              className="text-xs font-bold text-stone-700 hover:text-stone-950 underline underline-offset-4 transition-colors cursor-pointer"
            >
              Read Architecture &amp; Security Specs &rarr;
            </button>
          </div>

          {/* Hero Action CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/candidate"
              className="px-7 py-3 rounded-full bg-[#141416] hover:bg-black text-white font-extrabold text-xs transition-all shadow-sm flex items-center gap-2 hover:scale-[1.02] active:scale-95"
            >
              <ShieldCheck className="w-4 h-4 text-[#EEF844]" />
              <span>Verify an Offer</span>
            </Link>
            <Link
              to="/registry"
              className="px-6 py-3 rounded-full glass-pill hover:bg-white text-stone-900 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
            >
              <span>Explore Platform</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Enterprise Offer Verification Interactive Card (Replaces the fake mobile UI) */}
        <div className="max-w-4xl mx-auto">
          <OfferVerificationPreview onOpenSpecs={() => openGovDoc('privacy')} />
        </div>

        {/* Trust Logos Ribbon */}
        <div className="mt-16 pt-8 border-t border-black/[0.06] flex flex-wrap items-center justify-center gap-8 sm:gap-14 text-[#8C8984] font-mono text-xs uppercase tracking-wider font-bold">
          <span>&bull; Google Workspace DNS</span>
          <span>&bull; Microsoft 365 Exchange</span>
          <span>&bull; Stripe Identity Standards</span>
          <span>&bull; AWS KMS Encryption</span>
          <span>&bull; SOC2 Ready Vault</span>
        </div>
      </section>

      {/* 2. START WITH SIMPLE STEPS SECTION */}
      <section id="how-it-works" className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141416] tracking-tight">
            Start With Simple Steps
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#6B6966]">
            Upload once. Get deterministic verification, corporate DNS validation, and compensation privacy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Step 1 */}
          <div className="glass-panel rounded-3xl p-8 text-center flex flex-col items-center hover:bg-white/90 transition-all">
            <div className="w-14 h-14 rounded-2xl bg-[#EEF844] flex items-center justify-center text-[#141416] font-bold text-xl mb-5 shadow-xs">
              01
            </div>
            <h3 className="text-base font-extrabold text-[#141416] mb-1.5">SHA-256 Fingerprinting</h3>
            <p className="text-xs text-[#6B6966] leading-relaxed max-w-xs font-medium">
              Binary digest hashing and cross-database duplicate letter collision detection.
            </p>
            <button
              onClick={() => openGovDoc('terms')}
              className="mt-3 text-[11px] font-bold text-stone-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Hashing specs</span>
              <span>&rarr;</span>
            </button>
          </div>

          {/* Step 2: Featured Yellow Step */}
          <div className="card-canary rounded-3xl p-8 text-center flex flex-col items-center transition-all scale-[1.02]">
            <div className="w-14 h-14 rounded-2xl bg-[#141416] text-[#EEF844] flex items-center justify-center font-bold text-xl mb-5 shadow-xs">
              02
            </div>
            <h3 className="text-base font-extrabold text-[#141416] mb-1.5">Deterministic Audit</h3>
            <p className="text-xs text-[#141416]/80 leading-relaxed max-w-xs font-medium">
              OCR breakdown, recruiter DNS resolution, and arithmetic salary verification.
            </p>
            <button
              onClick={() => openGovDoc('disclosure')}
              className="mt-3 text-[11px] font-black text-stone-950 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Audit protocols</span>
              <span>&rarr;</span>
            </button>
          </div>

          {/* Step 3 */}
          <div className="glass-panel rounded-3xl p-8 text-center flex flex-col items-center hover:bg-white/90 transition-all">
            <div className="w-14 h-14 rounded-2xl bg-[#F89B5F] text-white flex items-center justify-center font-bold text-xl mb-5 shadow-xs">
              03
            </div>
            <h3 className="text-base font-extrabold text-[#141416] mb-1.5">Compensation Vault</h3>
            <p className="text-xs text-[#6B6966] leading-relaxed max-w-xs font-medium">
              Zero-knowledge field encryption with instant HTTP 403 access revocation.
            </p>
            <button
              onClick={() => openGovDoc('privacy')}
              className="mt-3 text-[11px] font-bold text-stone-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Privacy architecture</span>
              <span>&rarr;</span>
            </button>
          </div>

        </div>
      </section>

      {/* 3. INCLUDED POWERFUL FEATURES SECTION */}
      <section id="features" className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141416] tracking-tight">
            Included Powerful Features
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#6B6966]">
            Real verification intelligence built without bloated AI gimmicks, powered by ground-truth deterministic rules.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          
          {/* Left: Real-time Verification Engine Metrics */}
          <div className="glass-panel rounded-3xl p-7 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
              <span className="text-xs font-black uppercase tracking-wider text-[#141416]">
                Offer Verification Engine Metrics
              </span>
              <span className="text-xs font-mono font-bold text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 rounded-full">
                Active Cluster
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-1">
                <span className="text-[11px] text-[#6B6966] font-medium block">Total Scans</span>
                <span className="text-2xl font-black text-[#141416] font-mono">14,820</span>
                <span className="text-[10px] text-emerald-700 font-bold block">100% Deterministic</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-1">
                <span className="text-[11px] text-[#6B6966] font-medium block">Spoof Collisions</span>
                <span className="text-2xl font-black text-[#e11d48] font-mono">142</span>
                <span className="text-[10px] text-[#e11d48] font-bold block">Blocked at Ingestion</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-1">
                <span className="text-[11px] text-[#6B6966] font-medium block">Corporate DNS Match</span>
                <span className="text-2xl font-black text-[#141416] font-mono">91.4%</span>
                <span className="text-[10px] text-stone-500 font-medium block">MX / SPF Validated</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-1">
                <span className="text-[11px] text-[#6B6966] font-medium block">Revocation Latency</span>
                <span className="text-2xl font-black text-emerald-700 font-mono">&lt; 15ms</span>
                <span className="text-[10px] text-emerald-700 font-bold block">Zero-Knowledge SLA</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => openGovDoc('disclosure')}
                className="text-xs font-bold text-stone-900 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Read Verification Architecture &amp; DNS Rules</span>
                <span>&rarr;</span>
              </button>
            </div>
          </div>

          {/* Right: Narrative & Checklist Points */}
          <div className="space-y-6 text-left">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-[#F89B5F] uppercase tracking-wider">
                Verifiable Architecture
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#141416] leading-tight tracking-tight">
                Streamline Verification Workflows
              </h3>
              <p className="text-xs sm:text-sm text-[#6B6966] leading-relaxed font-medium">
                Cryptographic document verification and tamper-evident audit guarantees.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { title: 'Arithmetic Balance', desc: 'Validates Fixed + Variable equals Total CTC.', linkText: 'Math specs', action: () => openGovDoc('disclosure') },
                { title: 'Corporate DNS Check', desc: 'Auto-flags free @gmail or @yahoo recruiter spoofing.', linkText: 'DNS rules', action: () => openGovDoc('disclosure') },
                { title: 'Zero-Knowledge Vault', desc: 'Candidate controls field-scoped permission grants.', linkText: 'Vault docs', action: () => openGovDoc('privacy') },
                { title: 'Instant Revocation', desc: 'Database-level HTTP 403 access lock on revocation.', linkText: 'Security SLA', action: () => openGovDoc('privacy') },
                { title: 'Confirmed Fraud Registry', desc: 'Public evidence records with formal due process appeals.', linkText: 'Explore registry', action: () => navigate('/registry') }
              ].map((pt, i) => (
                <div key={i} className="flex items-start justify-between gap-3 p-2 rounded-xl hover:bg-stone-50 transition-colors">
                  <div className="flex items-start gap-2.5">
                    <div className="w-4 h-4 rounded-full bg-[#EEF844] text-[#141416] flex items-center justify-center shrink-0 mt-0.5 shadow-xs font-bold text-[10px]">
                      ✓
                    </div>
                    <div>
                      <span className="text-[#141416] font-bold block">{pt.title}</span>
                      <span className="text-[#6B6966] text-[11px] block">{pt.desc}</span>
                    </div>
                  </div>
                  <button
                    onClick={pt.action}
                    className="text-[11px] font-bold text-stone-900 hover:underline shrink-0 pt-0.5 cursor-pointer"
                  >
                    {pt.linkText} &rarr;
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* 4. CHOOSE THE PLAN YOU SUIT (PRICING SECTION) */}
      <section id="pricing" className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141416] tracking-tight">
            Choose The Plan You Suit
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#6B6966]">
            Flexible verification plans for individual candidates, scaling employers, and enterprise background screening teams.
          </p>

          {/* Monthly / Annually Toggle */}
          <div className="mt-6 inline-flex items-center gap-3 p-1 rounded-full glass-pill text-xs shadow-xs">
            <span className={`px-3 py-1 rounded-full font-bold transition-colors ${billingCycle === 'monthly' ? 'bg-[#141416] text-white' : 'text-[#6B6966]'}`}>
              Monthly
            </span>
            <button
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annually' : 'monthly')}
              className="w-10 h-5 rounded-full bg-[#141416] relative transition-colors focus:outline-none"
            >
              <span className={`block w-4 h-4 rounded-full bg-[#EEF844] transition-transform ${billingCycle === 'annually' ? 'translate-x-5' : 'translate-x-1'}`} />
            </button>
            <span className={`px-3 py-1 rounded-full font-bold transition-colors ${billingCycle === 'annually' ? 'bg-[#141416] text-white' : 'text-[#6B6966]'}`}>
              Annually
            </span>
          </div>
        </div>

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          
          {/* Card 1: Startup */}
          <div className="glass-panel rounded-3xl p-7 flex flex-col justify-between hover:bg-white/90 transition-all">
            <div>
              <div className="mb-4">
                <h3 className="text-base font-extrabold text-[#141416]">Startup</h3>
                <p className="text-[11px] text-[#6B6966] mt-0.5">For small businesses and job candidates</p>
              </div>

              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-3xl font-black text-[#141416] font-mono">$20</span>
                <span className="text-xs text-[#8C8984]">/ 10 users per month</span>
              </div>

              <Link
                to="/signup?role=candidate"
                className="block text-center w-full py-2.5 rounded-full border border-stone-300 bg-white hover:bg-stone-100 text-[#141416] font-bold text-xs transition-colors mb-6 shadow-xs"
              >
                Sign Up as Candidate
              </Link>

              <div className="space-y-2.5 text-xs text-[#141416]">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>10 Offer Verifications &amp; Fingerprints</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Full Compensation Privacy Vault</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Granular Consent Controls</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Instant Revocation Rights</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Popular (The Signature Yellow Card) */}
          <div className="card-canary rounded-3xl p-7 flex flex-col justify-between relative shadow-lg scale-[1.03]">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#141416] text-[#EEF844] font-black text-[10px] tracking-wider uppercase">
              Popular
            </span>

            <div>
              <div className="mb-4">
                <h3 className="text-base font-extrabold text-[#141416]">Popular</h3>
                <p className="text-[11px] text-[#141416]/70 mt-0.5">For scaling startups and HR teams</p>
              </div>

              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-3xl font-black text-[#141416] font-mono">$70</span>
                <span className="text-xs text-[#141416]/70">/ 50 users per month</span>
              </div>

              <Link
                to="/signup?role=hr"
                className="block text-center w-full py-2.5 rounded-full bg-[#141416] hover:bg-black text-white font-extrabold text-xs transition-colors shadow-sm mb-6"
              >
                Sign Up as HR Recruiter
              </Link>

              <div className="space-y-2.5 text-xs text-[#141416] font-semibold">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Unlimited Candidate Verification Requests</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Automated Corporate Domain Verification</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Cross-Database Duplicate Detection</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Complete Compensation Audit Logs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Enterprise */}
          <div className="glass-panel rounded-3xl p-7 flex flex-col justify-between hover:bg-white/90 transition-all">
            <div>
              <div className="mb-4">
                <h3 className="text-base font-extrabold text-[#141416]">Enterprise</h3>
                <p className="text-[11px] text-[#6B6966] mt-0.5">For enterprise screening &amp; background checks</p>
              </div>

              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-3xl font-black text-[#141416] font-mono">$90</span>
                <span className="text-xs text-[#8C8984]">/ Team per month</span>
              </div>

              <Link
                to="/signup?role=admin"
                className="block text-center w-full py-2.5 rounded-full border border-stone-300 bg-white hover:bg-stone-100 text-[#141416] font-bold text-xs transition-colors mb-6 shadow-xs"
              >
                Sign Up as Compliance Admin
              </Link>

              <div className="space-y-2.5 text-xs text-[#141416]">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>ATS &amp; HRIS Integration Webhooks</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Dedicated Compliance Officer Support</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#141416]"></span>
                  <span>Custom Legal Appeal SLA Guarantees</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 5. AUDIENCES (CANDIDATES & HR) */}
      <section id="candidates" className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
        <div className="glass-panel rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl space-y-2 text-left">
            <span className="text-xs font-mono font-bold text-[#F89B5F] uppercase tracking-wider">Candidate Protection</span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#141416]">Your career. Your documents. Your control.</h3>
            <p className="text-xs sm:text-sm text-[#6B6966] leading-relaxed font-medium">
              Verify genuine employment offers with granular compensation privacy and instant revocation.
            </p>
            <div>
              <button
                onClick={() => openGovDoc('privacy')}
                className="text-xs font-bold text-stone-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Read data privacy manifesto &rarr;</span>
              </button>
            </div>
          </div>
          <button
            onClick={handleQuickVerify}
            className="px-6 py-3 rounded-full bg-[#141416] hover:bg-black text-white font-extrabold text-xs shrink-0 transition-colors shadow-sm"
          >
            Launch Candidate Vault
          </button>
        </div>
      </section>

      {/* 6. FAQ */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#141416] tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3 text-xs sm:text-sm">
          {[
            {
              q: 'Does an exact SHA-256 hash match prove an offer is genuine?',
              a: 'No. SHA-256 confirms binary identical bytes, not legal authorization; OfferShield couples hashing with corporate DNS audits and official registries.',
              linkText: 'Read verification rules',
              action: () => openGovDoc('terms')
            },
            {
              q: 'Can a prospective employer view my current compensation without permission?',
              a: 'Never. Compensation data is field-encrypted; prospective employers can only access fields you explicitly grant for a limited duration.',
              linkText: 'Read zero-knowledge privacy policy',
              action: () => openGovDoc('privacy')
            },
            {
              q: 'What occurs when I revoke consent?',
              a: 'Revocation takes effect immediately in our database transaction; subsequent HR access attempts are blocked with HTTP 403 Forbidden.',
              linkText: 'View access SLA & security',
              action: () => openGovDoc('privacy')
            },
            {
              q: 'How does OfferShield prevent false fraud accusations against companies?',
              a: 'Reports undergo internal evidence verification before publication to the public registry, backed by guaranteed formal appeals.',
              linkText: 'Explore fraud governance appeals',
              action: () => navigate('/registry')
            }
          ].map((faq, i) => (
            <div key={i} className="glass-panel rounded-2xl p-5 text-left space-y-2">
              <h4 className="font-extrabold text-[#141416] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#F89B5F] shrink-0" />
                <span>{faq.q}</span>
              </h4>
              <p className="text-[#6B6966] leading-relaxed pl-6">{faq.a}</p>
              <div className="pl-6 pt-1">
                <button
                  onClick={faq.action}
                  className="text-[11px] font-bold text-stone-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{faq.linkText}</span>
                  <span>&rarr;</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <div className="card-canary rounded-3xl p-10 sm:p-14 max-w-4xl mx-auto space-y-5">
          <h2 className="text-3xl sm:text-4xl font-black text-[#141416] tracking-tight">
            Build a Recruitment Ecosystem Where Trust Is Verifiable.
          </h2>
          <p className="text-xs sm:text-sm text-[#141416]/80 max-w-xl mx-auto leading-relaxed font-medium">
            Protect your hiring credentials, detect duplicate offer letters, and join the verifiable recruitment trust platform.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/signup"
              className="px-8 py-3 rounded-full bg-[#141416] hover:bg-black text-white font-extrabold text-xs transition-all shadow-md flex items-center gap-2"
            >
              <span>Create Account Free</span>
              <ArrowRight className="w-4 h-4 text-[#EEF844]" />
            </Link>
            <Link
              to="/candidate"
              className="px-7 py-3 rounded-full bg-white hover:bg-stone-100 text-stone-900 font-extrabold text-xs transition-all shadow-sm border border-black/10"
            >
              Try Instant Demo
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Governance & Architecture Documentation Modal */}
      <GovernanceModal
        isOpen={govModalOpen}
        type={govModalType}
        onClose={() => setGovModalOpen(false)}
        onSwitchType={(t) => setGovModalType(t)}
      />

    </div>
  );
};
