import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationCenter } from './NotificationCenter';
import { Shield, Menu, X, ArrowRight, User as UserIcon } from 'lucide-react';
import { UserRole } from '../types';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getDashboardPath = (role?: UserRole) => {
    switch (role) {
      case 'candidate': return '/candidate';
      case 'hr': return '/hr';
      case 'admin': return '/admin';
      default: return '/login';
    }
  };

  const handleNavAnchor = (anchorId: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setMobileMenuOpen(false);

    if (window.location.pathname === '/' || window.location.pathname === '') {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', `/#${anchorId}`);
        return;
      }
    }
    navigate(`/#${anchorId}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#F8F5EE]/95 backdrop-blur-md border-b border-[#141416]/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Left: Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-8 h-8 rounded-xl bg-[#EEF844] border border-black/10 flex items-center justify-center text-[#141416] shadow-xs group-hover:scale-105 transition-transform">
              <Shield className="w-4 h-4 fill-[#141416]" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-[#141416]">OfferShield</span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-[#141416] text-[#EEF844] tracking-wider uppercase">AI</span>
            </div>
          </Link>

          {/* Right Aligned Navigation Container */}
          <div className="hidden lg:flex items-center gap-3.5 ml-auto">
            
            {/* Round Shape Nav Capsule (Matching the round shape nav pill from reference mockup) */}
            <nav className="flex items-center gap-5 text-xs text-[#6B6966] font-semibold bg-white px-5 sm:px-6 py-2 rounded-full border border-stone-200/90 shadow-xs">
              <button
                type="button"
                onClick={(e) => handleNavAnchor('how-it-works', e)}
                className="hover:text-[#141416] transition-colors cursor-pointer"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={(e) => handleNavAnchor('features', e)}
                className="hover:text-[#141416] transition-colors cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={(e) => handleNavAnchor('pricing', e)}
                className="hover:text-[#141416] transition-colors cursor-pointer"
              >
                Pricing
              </button>
              <Link to="/candidate" className="hover:text-[#141416] transition-colors">
                Candidate
              </Link>
              <Link to="/hr" className="hover:text-[#141416] transition-colors">
                HR Pro
              </Link>
              <Link to="/registry" className="hover:text-[#141416] transition-colors flex items-center gap-1.5 font-bold text-[#141416]">
                <span>Fraud Registry</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#F89B5F]"></span>
              </Link>
            </nav>

            {/* Notification Center Popover */}
            <NotificationCenter />

            {/* User Session Profile or Sign In / Sign Up */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-stone-200/90 hover:border-stone-400 shadow-xs transition-all group cursor-pointer"
                  title="View Profile & Platform Services"
                >
                  <div className="w-5 h-5 rounded-full bg-stone-900 text-[#EEF844] text-[10px] font-black flex items-center justify-center group-hover:scale-105 transition-transform">
                    {user.full_name
                      ? user.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
                      : 'U'}
                  </div>
                  <span className="text-xs font-bold text-stone-900 group-hover:text-black truncate max-w-[95px]">
                    {user.full_name?.split(' ')[0] || 'User'}
                  </span>
                </Link>

                <Link
                  to={getDashboardPath(user.role)}
                  className="px-3.5 py-2 rounded-full bg-[#141416] hover:bg-black text-white font-bold text-xs transition-colors flex items-center gap-1 shadow-sm"
                >
                  <span>Dashboard</span>
                  <ArrowRight className="w-3 h-3 text-[#EEF844]" />
                </Link>

                <button
                  onClick={logout}
                  className="px-3 py-2 rounded-full border border-stone-300 hover:bg-white text-stone-600 text-xs transition-colors font-medium cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-full text-[#141416] hover:bg-white text-xs font-bold transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 rounded-full bg-[#EEF844] hover:bg-[#E5EF3B] text-[#141416] font-black text-xs transition-all shadow-sm border border-black/10 flex items-center gap-1"
                >
                  <span>Sign Up Free</span>
                </Link>
              </div>
            )}
          </div>

          {/* Medium Screen View: Compact Round Nav + Controls */}
          <div className="hidden md:flex lg:hidden items-center gap-2.5 ml-auto">
            <nav className="flex items-center gap-3 text-xs text-[#6B6966] font-semibold bg-white px-4 py-1.5 rounded-full border border-stone-200/90 shadow-xs">
              <button
                type="button"
                onClick={(e) => handleNavAnchor('how-it-works', e)}
                className="hover:text-[#141416]"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={(e) => handleNavAnchor('features', e)}
                className="hover:text-[#141416]"
              >
                Features
              </button>
              <button
                type="button"
                onClick={(e) => handleNavAnchor('pricing', e)}
                className="hover:text-[#141416]"
              >
                Pricing
              </button>
              <Link to="/registry" className="hover:text-[#141416] font-bold text-[#141416]">
                Registry
              </Link>
            </nav>

            <NotificationCenter />

            <Link
              to="/profile"
              className="p-2 rounded-full bg-white border border-stone-200 text-stone-800"
              title="My Profile"
            >
              <UserIcon className="w-4 h-4" />
            </Link>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#141416] hover:bg-white transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Mobile Right Controls: Notification + Hamburger */}
          <div className="md:hidden flex items-center gap-2">
            <NotificationCenter />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#141416] hover:bg-white transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#141416]/[0.06] bg-[#F8F5EE] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2">
            <button
              type="button"
              onClick={(e) => handleNavAnchor('how-it-works', e)}
              className="text-left text-[#141416] text-xs font-bold py-1.5"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={(e) => handleNavAnchor('features', e)}
              className="text-left text-[#141416] text-xs font-bold py-1.5"
            >
              Features
            </button>
            <button
              type="button"
              onClick={(e) => handleNavAnchor('pricing', e)}
              className="text-left text-[#141416] text-xs font-bold py-1.5"
            >
              Pricing
            </button>
            <Link
              to="/candidate"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-[#141416] text-xs font-bold py-1.5"
            >
              Candidate Vault
            </Link>
            <Link
              to="/hr"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-[#141416] text-xs font-bold py-1.5"
            >
              HR Portal
            </Link>
            <Link
              to="/registry"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-[#F89B5F] text-xs font-bold py-1.5"
            >
              Fraud Registry
            </Link>
          </div>

          <div className="pt-2 border-t border-stone-200/80 space-y-2">
            {user ? (
              <div className="flex items-center gap-2 pt-1">
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 text-center rounded-full bg-white border border-stone-300 text-stone-900 text-xs font-bold"
                >
                  My Profile
                </Link>
                <Link
                  to={getDashboardPath(user.role)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 text-center rounded-full bg-[#141416] text-white text-xs font-bold"
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="px-3 py-2 rounded-full border border-stone-300 text-stone-700 text-xs font-bold"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 text-center rounded-full glass-pill text-xs font-bold text-stone-900 hover:bg-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 text-center rounded-full card-canary text-xs font-black text-stone-950 shadow-sm"
                >
                  Sign Up Free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};