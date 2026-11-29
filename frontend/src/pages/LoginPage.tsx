import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Lock, ArrowRight, UserCheck, Briefcase, Key, Sparkles } from 'lucide-react';
import { UserRole } from '../types';

export const LoginPage: React.FC = () => {
  const { login, switchDemoRole } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const u = await login(email, password);
      if (u.role === 'candidate') navigate('/candidate');
      else if (u.role === 'hr') navigate('/hr');
      else if (u.role === 'admin') navigate('/admin');
      else navigate('/');
    } catch (err: any) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setLoading(true);
    setError(null);
    try {
      await switchDemoRole(role);
      if (role === 'candidate') navigate('/candidate');
      else if (role === 'hr') navigate('/hr');
      else if (role === 'admin') navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl card-canary shadow-xs mb-2">
            <Shield className="w-6 h-6 text-stone-950 fill-stone-950/20" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">Sign in to OfferShield AI</h2>
          <p className="text-xs text-stone-500 font-medium">Verifiable recruitment trust, document integrity &amp; compensation privacy</p>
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

        {/* Form Box */}
        <div className="glass-panel p-6 rounded-3xl space-y-4 shadow-xs">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleCustomLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-stone-700 font-bold mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240] font-medium"
              />
            </div>

            <div>
              <label className="block text-stone-700 font-bold mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240] font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full card-canary font-black text-xs text-stone-950 transition-all shadow-sm hover:brightness-105 active:scale-95 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In with Credentials'}
            </button>
          </form>

          <div className="pt-3 border-t border-stone-200/80 text-center text-xs">
            <span className="text-stone-500">Don't have an account yet? </span>
            <Link to="/signup" className="font-extrabold text-[#141416] hover:underline underline-offset-2 ml-1">
              Sign Up Free &rarr;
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
