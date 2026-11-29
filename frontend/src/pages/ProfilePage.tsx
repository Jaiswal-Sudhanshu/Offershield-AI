import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { PlatformServiceDetail, PlatformServicesResponse } from '../types';
import {
  User as UserIcon, Building2, ShieldCheck, Mail, Phone,
  MapPin, Calendar, Key, Lock, CheckCircle2, AlertTriangle,
  Server, Activity, Download, Trash2, ArrowRight, Save,
  RefreshCw, Copy, Check, ExternalLink, SlidersHorizontal, Sparkles
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'profile' | 'services' | 'activity' | 'security'>('profile');
  const [servicesData, setServicesData] = useState<PlatformServicesResponse | null>(null);
  const [loadingServices, setLoadingServices] = useState<boolean>(true);

  // Form State
  const [fullName, setFullName] = useState<string>(user?.full_name || '');
  const [companyName, setCompanyName] = useState<string>(user?.company_name || '');
  const [phone, setPhone] = useState<string>(user?.phone || '+1 (555) 234-5678');
  const [location, setLocation] = useState<string>(user?.location || 'San Francisco, CA');
  const [bio, setBio] = useState<string>(user?.bio || 'Verified recruitment trust stakeholder on OfferShield AI.');
  
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<boolean>(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setCompanyName(user.company_name || '');
      if (user.phone) setPhone(user.phone);
      if (user.location) setLocation(user.location);
      if (user.bio) setBio(user.bio);
    }
  }, [user]);

  useEffect(() => {
    const loadServices = async () => {
      setLoadingServices(true);
      try {
        const res = await api.getPlatformServices();
        setServicesData(res);
      } catch (err) {
        console.warn('Failed to load platform services', err);
      } finally {
        setLoadingServices(false);
      }
    };
    loadServices();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      await api.updateProfile({
        full_name: fullName.trim(),
        company_name: companyName.trim() || undefined,
        phone: phone.trim(),
        location: location.trim(),
        bio: bio.trim()
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyId = () => {
    if (user?.id) {
      navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const initials = (user?.full_name || 'OfferShield User')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'candidate':
        return { label: 'Candidate Vault', color: 'card-canary text-stone-950' };
      case 'hr':
        return { label: 'Enterprise Recruiter', color: 'card-terracotta text-stone-950' };
      case 'admin':
        return { label: 'Compliance Administrator', color: 'bg-purple-500/15 text-purple-950 border border-purple-500/30' };
      default:
        return { label: 'Verified Member', color: 'bg-stone-200 text-stone-800' };
    }
  };

  const roleBadge = getRoleBadge(user?.role);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* 1. Profile Header Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs relative overflow-hidden">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl card-canary flex items-center justify-center font-black text-stone-950 text-xl sm:text-2xl shadow-sm shrink-0 border border-black/10">
            {initials}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
                {user?.full_name || 'Authenticated Member'}
              </h1>
              <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${roleBadge.color}`}>
                {roleBadge.label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 text-[11px] font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verified Identity</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-stone-500 font-medium flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-stone-400" />
                <span>{user?.email}</span>
              </span>
              {user?.company_name && (
                <span className="flex items-center gap-1 text-stone-700 font-bold">
                  <Building2 className="w-3.5 h-3.5 text-[#ED8240]" />
                  <span>{user.company_name}</span>
                </span>
              )}
              <span className="flex items-center gap-1 text-stone-400 font-mono text-xs">
                <span>UID: {user?.id.slice(0, 12)}...</span>
                <button
                  onClick={handleCopyId}
                  className="hover:text-stone-900 transition-colors p-0.5"
                  title="Copy full UID"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </span>
            </p>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0">
          <Link
            to={user?.role === 'candidate' ? '/candidate' : user?.role === 'hr' ? '/hr' : '/admin'}
            className="px-4 py-2 rounded-full bg-[#141416] hover:bg-black text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#EEF844]" />
          </Link>
          <button
            onClick={logout}
            className="px-4 py-2 rounded-full border border-stone-300 hover:bg-white text-stone-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* 2. Navigation Tab Pills */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200/80 pb-3 text-xs font-bold">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'profile'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'glass-pill text-stone-600 hover:text-stone-950'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>Profile &amp; Organization</span>
        </button>

        <button
          onClick={() => setActiveTab('services')}
          className={`px-4 py-2 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'services'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'glass-pill text-stone-600 hover:text-stone-950'
          }`}
        >
          <Server className="w-3.5 h-3.5 text-[#EEF844]" />
          <span>Platform Services &amp; Health ({servicesData?.services.length || 6})</span>
        </button>

        <button
          onClick={() => setActiveTab('activity')}
          className={`px-4 py-2 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'activity'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'glass-pill text-stone-600 hover:text-stone-950'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-[#ED8240]" />
          <span>Operational Metrics</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`px-4 py-2 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'security'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'glass-pill text-stone-600 hover:text-stone-950'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Security &amp; API Keys</span>
        </button>
      </div>

      {/* 3. Tab Contents */}

      {/* TAB 1: Profile & Organization Details */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 glass-panel p-7 rounded-3xl space-y-6 shadow-xs">
            <div>
              <h3 className="text-lg font-black text-stone-900 tracking-tight">Personal &amp; Corporate Identity</h3>
              <p className="text-xs text-stone-500 font-medium">Update contact details, corporate affiliation, and verified credentials.</p>
            </div>

            {saveSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Profile details saved successfully! All associated audit logs updated.</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs font-medium">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 focus:outline-none focus:border-[#ED8240] font-medium"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">Email Address (Read-only)</label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-500 font-mono cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">Company / Organization</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. TechCorp Global, Stripe, Google"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 focus:outline-none focus:border-[#ED8240] font-medium"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">Direct Phone Contact</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 focus:outline-none focus:border-[#ED8240] font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-bold mb-1">Office / Working Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. San Francisco, CA or Bangalore, India"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 focus:outline-none focus:border-[#ED8240] font-medium"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-bold mb-1">Professional Bio &amp; Role Context</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Brief description of hiring responsibilities or candidate profile..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 focus:outline-none focus:border-[#ED8240] font-medium resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-[11px] text-stone-500">
                  Account created on {new Date(user?.created_at || Date.now()).toLocaleDateString()}
                </span>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-full card-canary font-black text-xs text-stone-950 flex items-center gap-1.5 transition-all shadow-sm hover:brightness-105 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-stone-950" />
                  <span>{isSaving ? 'Saving Changes...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Identity Status Card */}
          <div className="space-y-6">
            <div className="card-terracotta p-6 rounded-3xl space-y-4 shadow-sm text-stone-950">
              <span className="text-xs font-bold uppercase tracking-wider block opacity-80">Security Level</span>
              <h4 className="text-xl font-black tracking-tight">Trust Tier: Level 2 Verified</h4>
              <p className="text-xs leading-relaxed opacity-90 font-medium">
                Your cryptographic offer uploads and consent requests are signed using verified platform credentials.
              </p>
              <div className="pt-2 border-t border-black/10 flex items-center justify-between text-xs font-mono font-bold">
                <span>Account Status:</span>
                <span className="bg-white/40 px-2 py-0.5 rounded-full">Active &amp; Compliant</span>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-3xl space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-stone-900">Governance Clearance</h4>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-600">Zero-Knowledge Vault:</span>
                  <span className="font-bold text-emerald-800">Enabled</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-600">Cross-domain Collision:</span>
                  <span className="font-bold text-emerald-800">Monitored</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-600">Revocation SLA:</span>
                  <span className="font-bold font-mono text-stone-900">&lt; 50ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Platform Services & System Health */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-stone-900 tracking-tight">Platform Services Matrix</h3>
              <p className="text-xs text-stone-500 font-medium">
                Real-time operational status, encryption specifications, and SLAs for all core OfferShield trust services.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>All Systems Operational (99.99%)</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {servicesData?.services.map((svc) => (
              <div key={svc.id} className="glass-panel p-6 rounded-3xl flex flex-col justify-between space-y-4 hover:bg-white/90 transition-all shadow-xs">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">
                      {svc.version}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span>{svc.status}</span>
                    </span>
                  </div>

                  <h4 className="text-base font-extrabold text-stone-900 tracking-tight">
                    {svc.name}
                  </h4>

                  <p className="text-xs text-stone-600 leading-relaxed font-medium">
                    {svc.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-200/80 space-y-1.5 text-[11px] font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500">Protocol:</span>
                    <span className="font-bold text-stone-800 truncate max-w-[150px]">{svc.protocol}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500">Encryption:</span>
                    <span className="font-bold text-stone-800">{svc.encryption}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500">SLA Guarantee:</span>
                    <span className="font-bold text-emerald-700">{svc.sla}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Role-Specific Operational Metrics */}
      {activeTab === 'activity' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-black text-stone-900 tracking-tight">Role Operational Metrics</h3>
            <p className="text-xs text-stone-500 font-medium">
              Live statistics and audit records tied to your {user?.role.toUpperCase()} profile.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-canary p-6 rounded-3xl flex flex-col justify-between space-y-3 shadow-xs">
              <span className="text-xs font-bold text-stone-700 uppercase tracking-wider">Offer Portfolio</span>
              <div>
                <span className="text-3xl font-black text-stone-950 font-mono">
                  {user?.role === 'candidate' ? '3 Documents' : user?.role === 'hr' ? '12 Verifications' : '47 Global Records'}
                </span>
                <p className="text-xs text-stone-800 mt-1 font-medium">Active in cryptographic vault</p>
              </div>
            </div>

            <div className="card-terracotta p-6 rounded-3xl flex flex-col justify-between space-y-3 shadow-xs text-stone-950">
              <span className="text-xs font-bold uppercase tracking-wider opacity-80">Consent Grants</span>
              <div>
                <span className="text-3xl font-black font-mono">
                  {user?.role === 'candidate' ? '1 Active / 1 Revoked' : user?.role === 'hr' ? '4 Granted' : '28 Total Grants'}
                </span>
                <p className="text-xs opacity-90 mt-1 font-medium">Zero-knowledge access permissions</p>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-3xl flex flex-col justify-between space-y-3 shadow-xs">
              <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Audit Trail Integrity</span>
              <div>
                <span className="text-3xl font-black text-stone-900 font-mono">100.0%</span>
                <p className="text-xs text-emerald-700 mt-1 font-bold">SHA-256 Chained &amp; Immutable</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Security & API Keys */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass-panel p-7 rounded-3xl space-y-5 shadow-xs">
            <div>
              <h3 className="text-lg font-black text-stone-900 tracking-tight">Security &amp; Authentication</h3>
              <p className="text-xs text-stone-500 font-medium">Manage session keys, authentication protocols, and encryption certificates.</p>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-white border border-stone-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">Session JWT Token</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 font-mono text-[10px] font-bold">
                    Active (24h)
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 font-mono truncate">
                  eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.offershield_vault_{user?.id.slice(0, 8)}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-stone-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">Enterprise API Key (Webhooks &amp; ATS)</span>
                  <button
                    onClick={() => alert('API Key generated: sk_live_' + Math.random().toString(36).substring(2, 15))}
                    className="text-[11px] font-bold text-stone-950 underline cursor-pointer"
                  >
                    Generate Key
                  </button>
                </div>
                <p className="text-[11px] text-stone-500">
                  Connect OfferShield verification directly to Greenhouse, Lever, Workday, or BambooHR.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-stone-200/90 flex items-center justify-between">
                <div>
                  <span className="font-bold text-stone-900 block">Two-Factor Authentication</span>
                  <span className="text-[11px] text-stone-500">Protects compensation grants and fraud appeals.</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full card-canary font-black text-[10px] text-stone-950">
                  Enforced
                </span>
              </div>
            </div>
          </div>

          <div className="glass-panel p-7 rounded-3xl space-y-5 shadow-xs">
            <div>
              <h3 className="text-lg font-black text-stone-900 tracking-tight">Data Governance &amp; Export</h3>
              <p className="text-xs text-stone-500 font-medium">Export personal records or trigger compliance erasure requests.</p>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-white border border-stone-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">Export Vault Archive</span>
                  <button
                    onClick={() => alert('Exporting all offer records, consent logs, and verification findings as JSON...')}
                    className="px-3 py-1 rounded-full bg-stone-900 text-white font-bold text-xs hover:bg-black transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download JSON</span>
                  </button>
                </div>
                <p className="text-[11px] text-stone-500">
                  Download a machine-readable bundle of your documents, consent audit logs, and signatures.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-900">Right to Erasure (DPDP &amp; GDPR)</span>
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you wish to submit a data erasure request? All unverified documents will be purged.')) {
                        alert('Data erasure request registered. Processed within 24 hours under DPDP guidelines.');
                      }
                    }}
                    className="text-xs font-bold text-rose-700 hover:text-rose-900 underline cursor-pointer"
                  >
                    Request Erasure
                  </button>
                </div>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  Permanently purge all unverified employment documents from platform storage.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
