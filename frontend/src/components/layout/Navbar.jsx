import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import { useAuthContext } from '../../features/auth/context/AuthContext';
import { useAiCoach } from '../../features/ai/context/AiCoachContext';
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
  const { openAiCoach } = useAiCoach();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
            width="32"
            height="32"
            className="w-8 h-8 object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <img
            src="/brand/RepReaper_Wordmark_White_600x150.png"
            alt="RepReaper"
            width="120"
            height="30"
            className="h-5 sm:h-6 w-auto object-contain"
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
        <div className="flex items-center gap-2 sm:gap-3">
          {isSignedIn ? (
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {/* Reaper AI Coach Button (Desktop/Tablet) */}
              <button
                onClick={openAiCoach}
                title="Consult Grim Reaper AI Coach"
                aria-label="Consult Grim Reaper AI Coach"
                className="hidden sm:flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#1F1F1F] border border-[#2E2E2E] hover:border-[#E10600] active:scale-[0.98] text-xs font-mono font-semibold text-white transition-all cursor-pointer"
              >
                <Skull className="w-3.5 h-3.5 text-[#E10600]" />
                <span>AI Coach</span>
              </button>

              {/* Mobile AI Coach Quick Icon */}
              <button
                onClick={openAiCoach}
                title="Consult Grim Reaper AI Coach"
                aria-label="Consult Grim Reaper AI Coach"
                className="sm:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#E10600] hover:bg-[#1F1F1F] active:scale-95 rounded-lg transition-all border border-red-950/40 bg-red-950/20"
              >
                <Skull className="w-5 h-5 text-[#E10600]" />
              </button>

              {/* Reaper Rank or Blood Pill (Desktop) */}
              {profile?.isXpMaxed || profile?.blood > 0 ? (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1F1F1F] border border-[#E10600] text-white">
                  <Droplets className="w-3 h-3 text-[#E10600] fill-current animate-pulse" />
                  <span className="text-xs font-brand tracking-wider font-bold text-white">
                    {profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : 'Sanguine'}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-300 font-bold tabular-nums">
                    B-LVL {profile?.bloodLevel || 1}
                  </span>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#1F1F1F] border border-[#2E2E2E]">
                  <span className="w-2 h-2 rounded-full bg-[#E10600]" />
                  <span className="text-xs font-brand tracking-wider font-bold text-white">
                    {rank}
                  </span>
                  <span className="text-[11px] font-mono text-neutral-300 tabular-nums">
                    LVL {level}
                  </span>
                </div>
              )}

              {/* Clerk User Button */}
              <div className="flex items-center gap-1 sm:gap-2">
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-8 h-8 sm:w-9 sm:h-9 border border-[#E10600]/60',
                    },
                  }}
                />
                <button
                  onClick={signOut}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-[#E10600] hover:bg-[#1F1F1F] rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Hamburger Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-300 hover:text-white hover:bg-[#1F1F1F] active:scale-95 rounded-lg transition-all"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/login"
                className="min-h-[44px] px-3 sm:px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] hover:text-[#E10600] flex items-center transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="min-h-[44px] px-3.5 sm:px-4 py-2.5 bg-[#E10600] hover:bg-[#C40500] active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider rounded-lg flex items-center transition-all shadow-md shadow-red-950/40"
              >
                Join Arena
              </Link>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-300 hover:text-white hover:bg-[#1F1F1F] active:scale-95 rounded-lg transition-all"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#141414]/98 backdrop-blur-xl border-b border-[#2E2E2E] px-4 py-4 space-y-2 animate-in slide-in-from-top-2 duration-200 shadow-2xl">
          {isSignedIn ? (
            <>
              {/* Mobile Rank Card */}
              <div className="p-3.5 rounded-xl bg-[#1F1F1F] border border-[#2E2E2E] flex items-center justify-between mb-3 shadow-md">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E10600] animate-pulse" />
                  <div>
                    <div className="text-xs font-brand uppercase font-bold text-white tracking-wider">
                      {profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : rank || 'Initiate'}
                    </div>
                    <div className="text-[10px] font-mono text-neutral-300">
                      {profile?.blood > 0 ? `Blood Level ${profile?.bloodLevel || 1}` : `Level ${level || 1}`}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAiCoach();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#E10600]/20 border border-[#E10600]/50 text-red-200 text-xs font-mono font-bold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                >
                  <Skull className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>AI Coach</span>
                </button>
              </div>

              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? 'bg-[#1F1F1F] text-white border border-[#E10600]/50'
                        : 'text-neutral-300 hover:text-white hover:bg-[#1F1F1F]/60'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-[#E10600]' : 'text-neutral-400'}`} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </>
          ) : (
            <div className="space-y-2 py-2">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1F1F1F]/60"
              >
                <Flame className="w-5 h-5 text-[#E10600]" />
                <span>Home</span>
              </Link>
              <Link
                to="/competitions"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white hover:bg-[#1F1F1F]/60"
              >
                <Shield className="w-5 h-5 text-[#E10600]" />
                <span>Arena Tournaments</span>
              </Link>
              <Link
                to="/leaderboards"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white hover:bg-[#1F1F1F]/60"
              >
                <Trophy className="w-5 h-5 text-[#E10600]" />
                <span>Leaderboard Ranks</span>
              </Link>
              <div className="pt-3 border-t border-[#2E2E2E] flex flex-col gap-2">
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[48px] px-4 py-3 bg-[#E10600] text-white rounded-xl font-bold text-center text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  Forge Athlete Account Free
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[48px] px-4 py-3 bg-[#1F1F1F] text-white border border-[#2E2E2E] rounded-xl font-bold text-center text-xs uppercase tracking-wider flex items-center justify-center"
                >
                  Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
