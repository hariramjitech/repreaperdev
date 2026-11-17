import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import { useAuthContext } from '../../features/auth/context/AuthContext';
import { ReaperAiCoachModal } from '../../features/ai/components/ReaperAiCoachModal';
import {
  Flame,
  Trophy,
  Shield,
  Dumbbell,
  BookOpen,
  MessageSquare,
  LogOut,
  Menu,
  X,
  Skull,
  Droplets
} from 'lucide-react';

export const Navbar = () => {
  const { isSignedIn, rank, level, signOut, profile } = useAuthContext();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAiCoachOpen, setIsAiCoachOpen] = useState(false);

  const navLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: Flame, authOnly: true },
    { label: 'Workouts', path: '/workouts', icon: Dumbbell, authOnly: true },
    { label: 'Codex', path: '/exercises', icon: BookOpen, authOnly: true },
    { label: 'Arena', path: '/competitions', icon: Shield, authOnly: true },
    { label: 'Leaderboard', path: '/leaderboards', icon: Trophy, authOnly: true },
    { label: 'Feed', path: '/feed', icon: MessageSquare, authOnly: true }
  ];

  const isActive = (path) => {
    if (path === '/workouts' && location.pathname.startsWith('/workouts')) return true;
    if (path === '/competitions' && location.pathname.startsWith('/competitions')) return true;
    return location.pathname === path;
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#0B0B0B]/95 backdrop-blur-md border-b border-[#2E2E2E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo — Official Master Assets per Brand Guide Section 02 */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
            alt="RepReaper Emblem"
            className="w-8 h-8 object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <img
            src="/brand/RepReaper_Wordmark_White_600x150.png"
            alt="RepReaper"
            className="h-5 sm:h-6 object-contain"
          />
        </Link>

        {/* Center Nav Links (Desktop) */}
        {isSignedIn && (
          <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl flex items-center gap-2 transition-colors ${
                    active
                      ? 'bg-[#1F1F1F] text-white border border-[#333333]'
                      : 'hover:text-white hover:bg-[#1F1F1F]/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#E10600]' : 'text-[#A3A3A3]'}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Section: Auth State */}
        <div className="flex items-center gap-3">
          {isSignedIn ? (
            <div className="flex items-center gap-2.5">
              {/* Reaper AI Coach Button */}
              <button
                onClick={() => setIsAiCoachOpen(true)}
                title="Consult Grim Reaper AI Coach"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1F1F1F] border border-[#2E2E2E] hover:border-[#E10600] text-xs font-mono font-semibold text-white transition-colors"
              >
                <Skull className="w-3.5 h-3.5 text-[#E10600]" />
                <span>AI Coach</span>
              </button>

              {/* Reaper Rank or Blood Pill */}
              {profile?.isXpMaxed || profile?.blood > 0 ? (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1F1F1F] border border-[#E10600] text-white">
                  <Droplets className="w-3 h-3 text-[#E10600] fill-current animate-pulse" />
                  <span className="text-xs font-brand tracking-wider font-bold text-white">
                    {profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : 'Sanguine'}
                  </span>
                  <span className="text-[10px] font-mono text-[#A3A3A3] font-bold tabular-nums">
                    B-LVL {profile?.bloodLevel || 1}
                  </span>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#1F1F1F] border border-[#2E2E2E]">
                  <span className="w-2 h-2 rounded-full bg-[#E10600]" />
                  <span className="text-xs font-brand tracking-wider font-bold text-white">
                    {rank}
                  </span>
                  <span className="text-[11px] font-mono text-[#A3A3A3] tabular-nums">
                    LVL {level}
                  </span>
                </div>
              )}

              {/* Clerk User Button */}
              <div className="flex items-center gap-2">
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-9 h-9 border border-[#E10600]/60',
                    },
                  }}
                />
                <button
                  onClick={signOut}
                  title="Sign Out"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-[#E10600] hover:bg-[#1F1F1F] rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Hamburger Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white hover:bg-[#1F1F1F] rounded-lg transition-colors"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="min-h-[44px] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] hover:text-[#E10600] flex items-center transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="min-h-[44px] px-4 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-semibold uppercase tracking-wider rounded-md flex items-center transition-colors"
              >
                Join Arena
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isSignedIn && mobileMenuOpen && (
        <div className="lg:hidden bg-[#1F1F1F] border-b border-[#333333] px-4 py-4 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`min-h-[44px] px-4 py-2.5 rounded-xl flex items-center gap-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-[#0B0B0B] text-white border border-[#333333]'
                    : 'text-[#A3A3A3] hover:text-white hover:bg-[#0B0B0B]/50'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#E10600]' : 'text-[#A3A3A3]'}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </div>
      )}
      {/* Reaper AI Coach Modal */}
      <ReaperAiCoachModal
        isOpen={isAiCoachOpen}
        onClose={() => setIsAiCoachOpen(false)}
      />
    </header>
  );
};

export default Navbar;
