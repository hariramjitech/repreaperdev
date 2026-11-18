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
  Utensils,
  Droplets,
  User,
} from 'lucide-react';

export const Navbar = () => {
  const { isSignedIn, rank, level, signOut, profile, role } = useAuthContext();
  const { openAiCoach } = useAiCoach();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Hide global navbar on dedicated auth routes for focused minimal authentication
  const authRoutes = ['/login', '/register', '/forgot-password'];
  if (authRoutes.some((route) => location.pathname.startsWith(route))) {
    return null;
  }

  const navLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: Flame, authOnly: true },
    { label: 'Workouts', path: '/workouts', icon: Dumbbell, authOnly: true },
    { label: 'Nutrition', path: '/nutrition', icon: Utensils, authOnly: true },
    { label: 'Codex', path: '/exercises', icon: BookOpen, authOnly: true },
    { label: 'Arena', path: '/competitions', icon: Shield, authOnly: true },
    { label: 'Leaderboard', path: '/leaderboards', icon: Trophy, authOnly: true },
    { label: 'Feed', path: '/feed', icon: MessageSquare, authOnly: true }
  ];

  const isActive = (path) => {
    if (path === '/workouts' && location.pathname.startsWith('/workouts')) return true;
    if (path === '/competitions' && location.pathname.startsWith('/competitions')) return true;
    if (path === '/exercises' && location.pathname.startsWith('/exercises')) return true;
    if (path === '/nutrition' && location.pathname.startsWith('/nutrition')) return true;
    return location.pathname === path;
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#0B0B0B]/90 backdrop-blur-xl border-b border-white/[0.06] shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-6 xl:px-8 h-16 flex items-center justify-between gap-3 lg:gap-4 xl:gap-6">
        {/* Brand Logo — Official Master Assets */}
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <div className="relative flex items-center justify-center">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              width="32"
              height="32"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_0_8px_rgba(225,6,0,0.35)]"
            />
          </div>
          <img
            src="/brand/RepReaper_Wordmark_White_600x150.png"
            alt="RepReaper"
            width="120"
            height="30"
            className="h-4 sm:h-5 w-auto max-w-[90px] xs:max-w-none object-contain shrink-0 select-none opacity-90 group-hover:opacity-100 transition-opacity"
          />
        </Link>

        {/* Center Nav Links — Streamlined Floating Glass Capsule */}
        {isSignedIn && (
          <nav className="hidden lg:flex items-center p-1 rounded-full bg-[#131313]/90 border border-white/[0.07] backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] shrink-0">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-medium tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white/[0.09] text-white font-semibold border border-white/[0.1] shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 transition-colors ${
                      active
                        ? 'text-[#E10600] drop-shadow-[0_0_6px_rgba(225,6,0,0.7)]'
                        : 'text-neutral-400'
                    }`}
                  />
                  <span>{link.label}</span>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] shadow-[0_0_6px_#E10600]" />
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Section: Auth State */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {isSignedIn ? (
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Admin Portal Quick Link for Admins */}
              {(role === 'ADMIN' || role === 'SUPER_ADMIN' || profile?.role === 'ADMIN' || profile?.role === 'SUPER_ADMIN') && (
                <a
                  href="http://localhost:5174"
                  target="_blank"
                  rel="noreferrer"
                  title="Open RepReaper Admin Portal"
                  className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-red-600/15 border border-red-500/30 text-red-400 hover:bg-red-600 hover:text-white transition-all text-[11px] font-mono font-bold uppercase tracking-wider shrink-0"
                >
                  <Shield className="w-3 h-3" />
                  <span>Admin Portal</span>
                </a>
              )}

              {/* Reaper AI Coach Summon Trigger (Desktop/Tablet) */}
              <button
                onClick={openAiCoach}
                title="Consult Grim Reaper AI Coach"
                aria-label="Consult Grim Reaper AI Coach"
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-red-950/35 to-neutral-900/50 hover:from-red-950/60 hover:to-neutral-900/80 border border-red-500/30 hover:border-red-500/60 transition-all text-xs font-semibold text-red-200 hover:text-white shadow-[0_0_12px_rgba(225,6,0,0.15)] hover:shadow-[0_0_18px_rgba(225,6,0,0.3)] active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E10600]" />
                </span>
                <Skull className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
                <span className="font-mono text-[11px] uppercase tracking-wider font-bold">
                  AI Coach
                </span>
              </button>

              {/* Mobile AI Coach Quick Icon */}
              <button
                onClick={openAiCoach}
                title="Consult Grim Reaper AI Coach"
                aria-label="Consult Grim Reaper AI Coach"
                className="sm:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#E10600] hover:bg-red-950/30 active:scale-95 transition-all border border-red-500/30 bg-red-950/20 shadow-[0_0_8px_rgba(225,6,0,0.2)] shrink-0 cursor-pointer"
              >
                <Skull className="w-4.5 h-4.5 text-[#E10600]" />
              </button>

              {/* Unified Athlete Profile & Progression Capsule */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 px-1.5 sm:pl-3 sm:pr-1 py-1 rounded-full bg-[#131313]/90 border border-white/[0.08] hover:border-white/[0.16] transition-all shadow-sm shrink-0">
                {/* Progression: Rank & Level (Navigates to Profile) */}
                <Link
                  to="/profile"
                  title="View Athlete & Gym Coach Profile"
                  className="hidden sm:flex items-center gap-1.5 hover:opacity-85 transition-opacity cursor-pointer group"
                >
                  {profile?.isXpMaxed || profile?.blood > 0 ? (
                    <Droplets className="w-3 h-3 text-[#E10600] fill-current animate-pulse shrink-0" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] shadow-[0_0_6px_#E10600] shrink-0" />
                  )}
                  <div className="flex flex-col text-left">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-brand font-bold uppercase tracking-wider text-white leading-none group-hover:text-[#E10600] transition-colors">
                        {profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : rank || 'Initiate'}
                      </span>
                      {(profile?.role === 'COACH' || profile?.isCoach) && (
                        <span className="px-1 py-0.2 rounded text-[8px] font-mono font-bold bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/30 uppercase">
                          COACH
                        </span>
                      )}
                    </div>
                    <span className="text-[9px] font-mono text-neutral-400 font-semibold leading-tight tracking-wider mt-0.5">
                      {profile?.blood > 0 ? `BLOOD LVL ${profile?.bloodLevel || 1}` : `LVL ${level || 1}`}
                    </span>
                  </div>
                </Link>

                {/* Delicate Divider */}
                <div className="hidden sm:block h-4 w-[1px] bg-white/[0.1] shrink-0" />

                {/* Athlete Avatar via Clerk */}
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-7 h-7 rounded-full border border-[#E10600]/60 hover:border-[#E10600] transition-colors shrink-0',
                    },
                  }}
                />

                {/* Sign Out Quick Action */}
                <button
                  onClick={signOut}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="w-7 h-7 flex items-center justify-center text-neutral-400 hover:text-[#E10600] hover:bg-white/[0.06] rounded-full transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Mobile Hamburger Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                className="lg:hidden w-9 h-9 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/[0.06] rounded-full transition-all shrink-0 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Link
                to="/login"
                className="px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-300 hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 bg-[#E10600] hover:bg-[#C40500] active:scale-95 text-white text-xs font-semibold uppercase tracking-wider rounded-full transition-all shadow-[0_0_12px_rgba(225,6,0,0.3)]"
              >
                Join Arena
              </Link>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Navigation Menu"
                className="lg:hidden w-9 h-9 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/[0.06] rounded-full transition-all shrink-0"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0D0D0D]/98 backdrop-blur-2xl border-b border-white/[0.08] px-4 py-4 space-y-2 animate-in slide-in-from-top-2 duration-200 shadow-2xl max-h-[calc(100vh-4rem)] overflow-y-auto scroll-touch safe-area-inset-bottom pb-8">
          {isSignedIn ? (
            <>
              {/* Mobile Rank Card */}
              <div className="p-3.5 rounded-2xl bg-[#141414] border border-white/[0.08] flex items-center justify-between mb-3 shadow-md">
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E10600] animate-pulse shadow-[0_0_8px_#E10600]" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-brand uppercase font-bold text-white tracking-wider">
                        {profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : rank || 'Initiate'}
                      </span>
                      {(profile?.role === 'COACH' || profile?.isCoach) && (
                        <span className="px-1.5 py-0.2 rounded text-[8px] font-mono font-bold bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/30 uppercase">
                          COACH
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-neutral-400">
                      {profile?.blood > 0 ? `Blood Level ${profile?.bloodLevel || 1}` : `Level ${level || 1}`} • View Profile
                    </div>
                  </div>
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAiCoach();
                  }}
                  className="px-3 py-1.5 rounded-full bg-red-950/40 border border-red-500/40 text-red-200 text-xs font-mono font-bold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-[0_0_10px_rgba(225,6,0,0.2)]"
                >
                  <Skull className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>AI Coach</span>
                </button>
              </div>

              {/* Mobile Profile Link */}
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className={`min-h-[44px] px-4 py-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold uppercase tracking-wider transition-all ${
                  location.pathname === '/profile'
                    ? 'bg-white/[0.08] text-white border border-white/[0.1] font-bold'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <User className={location.pathname === '/profile' ? 'w-4 h-4 text-[#E10600]' : 'w-4 h-4 text-neutral-400'} />
                <span>My Profile & Stats</span>
                {location.pathname === '/profile' && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#E10600] shadow-[0_0_6px_#E10600]" />
                )}
              </Link>

              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                const mobileLinkClassName = [
                  'min-h-[44px] px-4 py-2.5 rounded-xl flex items-center gap-3 text-xs font-semibold uppercase tracking-wider transition-all',
                  active
                    ? 'bg-white/[0.08] text-white border border-white/[0.1] font-bold'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]',
                ].join(' ');

                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileLinkClassName}
                  >
                    <Icon
                      className={active ? 'w-4 h-4 text-[#E10600]' : 'w-4 h-4 text-neutral-400'}
                    />
                    <span>{link.label}</span>
                    {active && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#E10600] shadow-[0_0_6px_#E10600]" />
                    )}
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
