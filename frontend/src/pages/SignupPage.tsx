import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, UserPlus, UserCheck, Briefcase, Key, Sparkles, Building2 } from 'lucide-react';
import { UserRole } from '../types';

export const SignupPage: React.FC = () => {
  const { register, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const roleParam = searchParams.get('role');
  const defaultRole = (roleParam === 'hr' || roleParam === 'admin' || roleParam === 'candidate') ? roleParam : 'candidate';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'candidate' | 'hr' | 'admin'>(defaultRole);
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (roleParam === 'hr' || roleParam === 'admin' || roleParam === 'candidate') {
      setRole(roleParam);
    }
  }, [roleParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        company_name: role === 'hr' ? companyName.trim() || 'Enterprise Employer' : undefined
      });

      if (role === 'candidate') navigate('/candidate');
      else if (role === 'hr') navigate('/hr');
      else if (role === 'admin') navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (roleType: UserRole) => {
    setLoading(true);
    setError(null);
    try {
      await switchDemoRole(roleType);
      if (roleType === 'candidate') navigate('/candidate');
      else if (roleType === 'hr') navigate('/hr');
      else if (roleType === 'admin') navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl card-canary shadow-xs mb-2">
            <UserPlus className="w-6 h-6 text-stone-950" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">Create OfferShield Account</h2>
          <p className="text-xs text-stone-500 font-medium">Join the verifiable recruitment trust &amp; compensation privacy network</p>
        </div>

        {/* 1-Click Demo Buttons for Hackathon Judges */}
        <div className="glass-panel p-5 rounded-3xl space-y-3 shadow-xs">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#ED8240]" />
            <span className="text-[11px] font-bold text-stone-700 uppercase tracking-wider block">
              1-Click Judge Demo Accounts:
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleDemoLogin('candidate')}
              disabled={loading}
              className="p-3 rounded-2xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-900 text-xs font-bold text-center transition-all flex flex-col items-center gap-1.5 shadow-xs hover:border-stone-400"
            >
              <div className="w-7 h-7 rounded-full card-canary flex items-center justify-center text-stone-950">
                <UserCheck className="w-4 h-4" />
              </div>
              <span>Candidate</span>
            </button>

            <button
              onClick={() => handleDemoLogin('hr')}
              disabled={loading}
              className="p-3 rounded-2xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-900 text-xs font-bold text-center transition-all flex flex-col items-center gap-1.5 shadow-xs hover:border-stone-400"
            >
              <div className="w-7 h-7 rounded-full card-terracotta flex items-center justify-center text-stone-950">
                <Briefcase className="w-4 h-4" />
              </div>
              <span>HR Pro</span>
            </button>

            <button
              onClick={() => handleDemoLogin('admin')}
              disabled={loading}
              className="p-3 rounded-2xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-900 text-xs font-bold text-center transition-all flex flex-col items-center gap-1.5 shadow-xs hover:border-stone-400"
            >
              <div className="w-7 h-7 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-900">
                <Key className="w-4 h-4" />
              </div>
              <span>Admin</span>
            </button>
          </div>
        </div>

        {/* Signup Form */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl space-y-4 shadow-xs">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Role Selection */}
            <div>
              <label className="block text-stone-700 font-bold mb-1.5">Account Type</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('candidate')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border ${
                    role === 'candidate'
                      ? 'card-canary border-black/10 shadow-xs'
                      : 'bg-white border-stone-200 text-stone-600 hover:border-stone-300'
                  }`}
                >
                  Candidate
                </button>
                <button
                  type="button"
                  onClick={() => setRole('hr')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border ${
                    role === 'hr'
                      ? 'card-canary border-black/10 shadow-xs'
                      : 'bg-white border-stone-200 text-stone-600 hover:border-stone-300'
                  }`}
                >
                  HR Recruiter
                </button>
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border ${
                    role === 'admin'
                      ? 'card-canary border-black/10 shadow-xs'
                      : 'bg-white border-stone-200 text-stone-600 hover:border-stone-300'
                  }`}
                >
                  Compliance
                </button>
              </div>
            </div>

            <div>
              <label className="block text-stone-700 font-bold mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Rivera or Sarah Jenkins"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240] font-medium"
              />
            </div>

            {role === 'hr' && (
              <div>
                <label className="block text-stone-700 font-bold mb-1">Company / Organization</label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. TechCorp Global, Stripe, Google"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240] font-medium"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-stone-700 font-bold mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240] font-medium"
              />
            </div>

            <div>
              <label className="block text-stone-700 font-bold mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240] font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full card-canary font-black text-xs text-stone-950 transition-all shadow-sm hover:brightness-105 active:scale-95 disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Create Account & Enter Platform'}
            </button>
          </form>

          <div className="pt-3 border-t border-stone-200/80 text-center text-xs">
            <span className="text-stone-500">Already have an account? </span>
            <Link to="/login" className="font-bold text-stone-950 hover:underline">
              Sign In
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-stone-500 font-bold">
          <Link to="/" className="hover:text-stone-900 transition-colors">&larr; Return to Home</Link>
        </p>

      </div>
    </div>
  );
};
