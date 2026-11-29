import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { NotificationCenter } from './NotificationCenter';
import {
  ShieldCheck, AlertOctagon, Lock, Eye, EyeOff, Hash, CheckCircle2,
  FileText, SlidersHorizontal, ArrowUpRight, Search, Sparkles, MessageSquare
} from 'lucide-react';

export const HeroInteractivePreview: React.FC = () => {
  const { user } = useAuth();
  const displayName = user?.full_name || 'Alex Rivera';
  const displayEmail = user?.email || 'candidate@offershield.io';
  const isGuest = !user;
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AR';

  const [activeTab, setActiveTab] = useState<'genuine' | 'suspicious'>('genuine');
  const [consentGranted, setConsentGranted] = useState<boolean>(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'genuine' | 'suspicious'>('all');

  const handleFilterClick = (filter: 'genuine' | 'suspicious') => {
    setActiveTab(filter);
    setSelectedFilter(filter);
  };

  const clearFilter = () => {
    setSelectedFilter('all');
    setActiveTab('genuine');
  };

  return (
    <div className="w-full space-y-6 text-left">
      
      {/* 1. Top App Header - Matching Screen 1 & Screen 3 from Reference Image */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-black/[0.06]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-200 border border-stone-900/10 flex items-center justify-center font-extrabold text-stone-900 text-xs shadow-xs">
            {initials}
          </div>
          <div>
            <span className="text-[11px] text-stone-500 font-medium block">
              {isGuest ? 'Welcome back' : `Welcome back • ${displayEmail}`}
            </span>
            <h4 className="text-sm font-black text-stone-900 tracking-tight">
              Hello, {displayName}
            </h4>
          </div>
        </div>

        {/* Search & Notification Action Icons from Reference Image */}
        <div className="flex items-center gap-2">
          {user && (
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-stone-100 text-stone-700 border border-stone-200">
              {user.role}
            </span>
          )}
          <div className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-stone-700 cursor-pointer hover:bg-white shadow-xs">
            <Search className="w-4 h-4" />
          </div>
          <NotificationCenter />
        </div>
      </div>

      {/* 2. Section Headline & Interactive Filter Pills */}
      <div className="space-y-3">
        <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          Offer Intelligence &amp; Verification Hub 🤖
        </h2>

        {/* Interactive Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={clearFilter}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all ${
              selectedFilter === 'all'
                ? 'bg-stone-950 text-white shadow-xs'
                : 'glass-pill text-stone-700 hover:text-stone-950'
            }`}
          >
            Filter Data
          </button>

          <button
            onClick={() => handleFilterClick('genuine')}
            className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
              selectedFilter === 'genuine' || activeTab === 'genuine'
                ? 'card-canary font-black shadow-xs'
                : 'glass-pill text-stone-700 hover:text-stone-950'
            }`}
          >
            <span>Verified Offers</span>
            <span className="text-stone-500">&times;</span>
          </button>

          <button
            onClick={() => handleFilterClick('suspicious')}
            className={`px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all ${
              selectedFilter === 'suspicious' || activeTab === 'suspicious'
                ? 'bg-[#ED8240] text-white shadow-xs'
                : 'glass-pill text-stone-700 hover:text-stone-950'
            }`}
          >
            <span>Suspicious Flags</span>
            <span className={activeTab === 'suspicious' ? 'text-white/80' : 'text-stone-500'}>&times;</span>
          </button>

          <div className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-stone-600 cursor-pointer hover:bg-white shadow-xs">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* 3. The Two Key Cards (Canary Yellow & Terracotta Sunset from Reference Image) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        
        {/* Card 1: CANARY YELLOW CARD (Left Screen in Reference) */}
        <div className="card-canary rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all hover:shadow-md">
          <div>
            {/* Top Row: Avatar Stack + Module Tags + Option Dots */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center -space-x-1.5">
                <div className="w-6 h-6 rounded-full bg-stone-900 text-white text-[9px] font-bold flex items-center justify-center border border-white">G</div>
                <div className="w-6 h-6 rounded-full bg-[#ED8240] text-white text-[9px] font-bold flex items-center justify-center border border-white">M</div>
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center border border-white">S</div>
                <div className="w-6 h-6 rounded-full bg-stone-950 text-[#EEF844] text-[9px] font-black flex items-center justify-center border border-white">+5</div>
              </div>
              <span className="text-[11px] font-bold text-stone-900/70">
                {activeTab === 'genuine' ? 'Widgets: 6 Modules' : 'Anomalies: 2 Flagged'}
              </span>
            </div>

            <span className="text-[11px] font-semibold text-stone-800/70 block mb-1">
              {activeTab === 'genuine' ? 'Updated 2h ago' : 'Alert fired 5m ago'}
            </span>

            {/* Card Title */}
            <h3 className="text-xl sm:text-2xl font-black text-stone-950 tracking-tight leading-tight mb-5">
              {activeTab === 'genuine'
                ? 'Offer Verification Overview Summary'
                : 'Suspicious Recruiter Domain & Advance Fee Detected'}
            </h3>
          </div>

          {/* Sub-Cards: Stated Compensation & Integrity Rating */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/70 backdrop-blur-xs border border-black/5">
              <span className="text-[10px] font-bold text-stone-600 block mb-0.5">Total Compensation</span>
              <span className="text-lg font-black text-stone-950 font-mono">
                {activeTab === 'genuine' ? '₹28,00,000' : '₹35,00,000'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/70 backdrop-blur-xs border border-black/5">
              <span className="text-[10px] font-bold text-stone-600 block mb-0.5">Integrity Rating</span>
              <span className="text-lg font-black font-mono flex items-center gap-1">
                {activeTab === 'genuine' ? (
                  <>
                    <span className="text-stone-950">+98%</span>
                    <span className="text-xs text-emerald-700 font-bold">✓</span>
                  </>
                ) : (
                  <>
                    <span className="text-rose-700">Flagged</span>
                    <span className="text-xs text-rose-700">⚠</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: TERRACOTTA CARD WITH BAR CHART (Right Screen in Reference) */}
        <div className="card-terracotta rounded-3xl p-6 sm:p-7 flex flex-col justify-between text-stone-950 transition-all hover:shadow-md">
          <div>
            {/* Header with Title and Control Buttons */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-stone-950" />
                <span className="text-xs font-black uppercase tracking-wider text-stone-950/80">
                  Total Verified Registry
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-7 h-7 rounded-full bg-white/30 flex items-center justify-center cursor-pointer">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </div>
                <div className="w-7 h-7 rounded-full bg-white/30 flex items-center justify-center cursor-pointer">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Big Stat */}
            <div className="mb-4">
              <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-stone-950">
                124,860
              </span>
              <span className="text-xs font-bold text-stone-950/70 ml-2">all time offers</span>
            </div>
          </div>

          {/* 7-Month Bar Chart with Highlight Tooltip (March 19,440) */}
          <div className="space-y-1">
            <div className="relative pt-6">
              <div className="absolute top-0 left-[38%] -translate-x-1/2 px-2.5 py-0.5 rounded-full card-canary text-stone-950 text-[10px] font-black shadow-xs font-mono">
                19,440
              </div>

              <div className="h-24 flex items-end justify-between gap-2 px-1">
                {[
                  { m: 'Jan', h: '45%' },
                  { m: 'Feb', h: '35%' },
                  { m: 'Mar', h: '90%', active: true },
                  { m: 'Apr', h: '60%' },
                  { m: 'May', h: '75%' },
                  { m: 'Jun', h: '70%' },
                  { m: 'Jul', h: '85%' },
                ].map((bar, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      style={{ height: bar.h }}
                      className={`w-full rounded-t-md transition-all ${
                        bar.active
                          ? 'bg-stone-950 shadow-xs'
                          : 'bg-black/20 hover:bg-black/30'
                      }`}
                    />
                    <span className="text-[10px] font-bold text-stone-950/70 font-mono">{bar.m}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* 4. Center Assistant & Suggestion Bubble (Center Screen from Reference) */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        
        {/* Yellow AI Suggestion Bubble */}
        <div className="p-4 rounded-2xl card-canary flex items-start gap-3 shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-stone-950 text-[#EEF844] flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-stone-950 mb-0.5">
              AI Suggestion Bubble
            </h4>
            <p className="text-xs sm:text-sm text-stone-900 font-semibold leading-relaxed">
              {activeTab === 'genuine'
                ? 'Recruiter email hr@google.com authenticated against Google corporate DNS. Arithmetic check verified: Fixed (₹22L) + Variable (₹6L) equals Total CTC (₹28L).'
                : 'CRITICAL ALERT: Purported Barclays offer was issued from public webmail desk.inbox@gmail.com and requested a Rs 15,000 document fee.'}
            </p>
          </div>
        </div>

        {/* Dual Comparative Bars (88% Verified Corporate vs 12% Public Spoofing) */}
        <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-white border border-stone-200/80">
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-sm font-black text-stone-900">88% Corporate</span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Passed DNS</span>
            </div>
            <div className="w-full bg-stone-100 rounded-full h-3 overflow-hidden">
              <div className="bg-[#EEF844] h-full rounded-full border border-black/10" style={{ width: '88%' }}></div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-sm font-black text-stone-900">12% Flagged</span>
              <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">Public Webmail</span>
            </div>
            <div className="w-full bg-stone-100 rounded-full h-3 overflow-hidden">
              <div className="bg-[#ED8240] h-full rounded-full" style={{ width: '12%' }}></div>
            </div>
          </div>
        </div>

        {/* Interactive Compensation Vault Toggle */}
        <div className="p-4 rounded-2xl bg-white border border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#ED8240]" />
              <span className="text-xs font-black text-stone-950 uppercase tracking-wider">Zero-Knowledge Compensation Vault</span>
            </div>
            <p className="text-xs text-stone-600 font-medium">
              {consentGranted
                ? 'Consent active: Decrypted values visible only for permitted fields.'
                : 'Compensation encrypted: Employers cannot view compensation numbers without candidate consent.'}
            </p>
          </div>

          <button
            onClick={() => setConsentGranted(!consentGranted)}
            className="px-5 py-2.5 rounded-full bg-stone-950 hover:bg-stone-800 text-white text-xs font-bold transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto shadow-xs"
          >
            {consentGranted ? <EyeOff className="w-3.5 h-3.5 text-[#EEF844]" /> : <Eye className="w-3.5 h-3.5 text-[#EEF844]" />}
            <span>{consentGranted ? 'Revoke Consent' : 'Simulate HR Consent Grant'}</span>
          </button>
        </div>

        {/* Decrypted / Masked Figures Row */}
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F8F5EE] border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block mb-0.5 uppercase tracking-wider">Total CTC</span>
            <span className="font-mono text-sm sm:text-base font-black text-stone-950">
              {consentGranted ? (activeTab === 'genuine' ? '₹ 28,00,000' : '₹ 35,00,000') : '••••••••••••'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8F5EE] border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block mb-0.5 uppercase tracking-wider">Fixed Base</span>
            <span className="font-mono text-sm sm:text-base font-black text-stone-950">
              {consentGranted ? (activeTab === 'genuine' ? '₹ 22,00,000' : '₹ 25,00,000') : '••••••••••••'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8F5EE] border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block mb-0.5 uppercase tracking-wider">Variable Bonus</span>
            <span className="font-mono text-sm sm:text-base font-black text-stone-950">
              {consentGranted ? (activeTab === 'genuine' ? '₹ 6,00,000' : '₹ 10,00,000') : '••••••••••••'}
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};
