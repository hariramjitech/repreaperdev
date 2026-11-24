import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, Flame, Trophy, ArrowLeft } from 'lucide-react';

export const AuthLayout = ({
  children,
  mode, // 'login' | 'register' | 'forgot-password'
  title,
  subtitle
}) => {
  const location = useLocation();

  // Deduce mode from pathname if not explicitly passed
  const currentMode =
    mode ||
    (location.pathname.startsWith('/register')
      ? 'register'
      : location.pathname.startsWith('/forgot-password')
      ? 'forgot-password'
      : 'login');

  const defaultTitles = {
    login: {
      title: 'Athlete Sign In',
      subtitle: 'Sign in to track your PRs, claim daily quests, and dominate the leaderboards.'
    },
    register: {
      title: 'Forge Your Legacy',
      subtitle: 'Join India\'s premier gamified arena. Climb from Trainee to Grim Reaper.'
    },
    'forgot-password': {
      title: 'Recover Account',
      subtitle: 'Reset your password and regain access to the arena.'
    }
  };

  const resolvedTitle = title ?? defaultTitles[currentMode]?.title;
  const resolvedSubtitle = subtitle ?? defaultTitles[currentMode]?.subtitle;

  return (
    <div className="min-h-screen lg:h-screen lg:max-h-screen w-full bg-[#0B0B0B] text-white flex flex-col lg:flex-row lg:overflow-hidden relative selection:bg-[#E10600] selection:text-white font-sans">
      {/* =========================================================================
          Left Column: Brand Hero Presentation (Desktop — Zero Scroll)
          ========================================================================= */}
      <div className="hidden lg:flex lg:w-1/2 h-full flex-col justify-between p-6 xl:p-10 2xl:p-14 relative border-r border-white/[0.08] bg-gradient-to-b from-[#161616] via-[#101010] to-[#0B0B0B] overflow-hidden select-none">
        {/* Tactical Cyberpunk Grid Backdrop */}
        <div className="absolute inset-0 tactical-grid pointer-events-none opacity-25" />

        {/* Ambient Crimson Aura Glow */}
        <div className="absolute -left-12 top-1/3 w-80 h-80 pointer-events-none bg-[radial-gradient(circle,rgba(225,6,0,0.1),transparent_70%)]" />

        {/* Top: Logo Lockup */}
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              width="38"
              height="38"
              className="w-9 h-9 object-contain transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_0_12px_rgba(225,6,0,0.45)]"
            />
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="150"
              height="38"
              className="h-6 w-auto object-contain opacity-95 group-hover:opacity-100 transition-opacity"
            />
          </Link>
        </div>

        {/* Middle: Hero Pitch & Value Pillars */}
        <div className="relative z-10 max-w-lg my-auto py-2 xl:py-4">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] font-mono uppercase tracking-wider text-neutral-300 mb-3 xl:mb-4 select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] shadow-[0_0_8px_#E10600]" />
            Competitive Fitness RPG
          </div>

          <h1 className="font-brand text-3xl xl:text-4xl 2xl:text-5xl font-black tracking-tight leading-[1.12] text-white">
            FORGE IRON.<br />
            <span className="text-[#E10600] drop-shadow-[0_0_24px_rgba(225,6,0,0.4)]">REAP GLORY.</span>
          </h1>

          <p className="mt-3 text-xs xl:text-sm text-neutral-400 leading-relaxed max-w-md">
            Step into India's premier gamified strength arena. Log raw barbell volume, complete daily grim quests, and climb through 7 lethal Reaper Ranks from Trainee to Grim Reaper.
          </p>

          {/* Feature Highlights — Compact & Sleek */}
          <div className="mt-5 xl:mt-6 space-y-2 xl:space-y-2.5">
            <div className="flex items-center gap-3 p-2.5 xl:p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] transition-colors">
              <div className="p-2 rounded-lg bg-[#0B0B0B] border border-white/[0.08] text-white shrink-0">
                <Trophy className="w-4 h-4 text-white" />
              </div>
              <div>
                <h4 className="text-xs xl:text-sm font-semibold text-white">Live Arena Competitions</h4>
                <p className="text-[11px] xl:text-xs text-neutral-400 mt-0.5">Verified referee queues, dynamic leaderboards, and regional tournaments.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-2.5 xl:p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] transition-colors">
              <div className="p-2 rounded-lg bg-[#0B0B0B] border border-red-500/30 text-[#E10600] shrink-0 shadow-[0_0_10px_rgba(225,6,0,0.2)]">
                <Flame className="w-4 h-4 text-[#E10600]" />
              </div>
              <div>
                <h4 className="text-xs xl:text-sm font-semibold text-white">RPG Progression Engine</h4>
                <p className="text-[11px] xl:text-xs text-neutral-400 mt-0.5">Every set of squats, deadlifts, and bench press earns server-validated XP.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-2.5 xl:p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] transition-colors">
              <div className="p-2 rounded-lg bg-[#0B0B0B] border border-white/[0.08] text-white shrink-0">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div>
                <h4 className="text-xs xl:text-sm font-semibold text-white">Ethical Athlete Progression</h4>
                <p className="text-[11px] xl:text-xs text-neutral-400 mt-0.5">Non-punitive rest day recovery, zero streak decay, and privacy guarded by default.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom: Meta Footer */}
        <div className="relative z-10 pt-3 border-t border-white/[0.06] text-[11px] font-mono text-neutral-500 flex items-center justify-between">
          <span>RepReaper System v1.0</span>
          <span>© 2026 RepReaper Inc.</span>
        </div>
      </div>

      {/* =========================================================================
          Right Column: Auth Form Panel (Zero Scroll on Desktop)
          ========================================================================= */}
      <div className="w-full lg:w-1/2 h-full min-h-screen lg:min-h-0 flex flex-col justify-between p-4 sm:p-6 lg:p-8 xl:p-10 relative overflow-y-auto lg:overflow-hidden bg-[#0B0B0B]">
        {/* Soft Ambient Crimson Light */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] pointer-events-none bg-[radial-gradient(circle,rgba(225,6,0,0.06),transparent_70%)]" />

        {/* Top Bar Navigation */}
        <div className="flex items-center justify-between relative z-10 shrink-0 mb-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-white transition-colors py-1.5 px-2.5 rounded-lg hover:bg-white/[0.04] group"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
            <span>Back to Arena</span>
          </Link>

          {/* Mobile Brand Mark (Visible only on mobile/tablet) */}
          <div className="lg:hidden flex items-center gap-2">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              width="26"
              height="26"
              className="w-6 h-6 object-contain drop-shadow-[0_0_8px_rgba(225,6,0,0.5)]"
            />
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="100"
              height="25"
              className="h-4.5 w-auto object-contain"
            />
          </div>

          {/* Desktop Context Switcher */}
          <div className="hidden sm:block text-xs text-neutral-400">
            {currentMode === 'login' && (
              <span>
                New athlete?{' '}
                <Link to="/register" className="text-white hover:text-[#E10600] font-semibold transition-colors">
                  Join Arena
                </Link>
              </span>
            )}
            {currentMode === 'register' && (
              <span>
                Already an athlete?{' '}
                <Link to="/login" className="text-white hover:text-[#E10600] font-semibold transition-colors">
                  Sign In
                </Link>
              </span>
            )}
            {currentMode === 'forgot-password' && (
              <Link to="/login" className="text-neutral-400 hover:text-white font-semibold transition-colors">
                Back to Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Centered Auth Card Container */}
        <div className="w-full max-w-[420px] mx-auto my-auto relative z-10 flex flex-col items-center py-2 shrink-0">
          {/* Tactical Segmented Pill Switcher (Login <-> Register) */}
          {(currentMode === 'login' || currentMode === 'register') && (
            <div className="flex p-1 bg-[#141414] rounded-xl border border-white/[0.08] mb-3 w-full max-w-[280px] shadow-inner select-none">
              <Link
                to="/login"
                className={`flex-1 py-1.5 text-center text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                  currentMode === 'login'
                    ? 'bg-[#222222] text-white shadow-sm border border-white/[0.1]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className={`flex-1 py-1.5 text-center text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                  currentMode === 'register'
                    ? 'bg-[#E10600] text-white shadow-[0_0_14px_rgba(225,6,0,0.45)]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Join Arena
              </Link>
            </div>
          )}

          {/* Card Surface Container */}
          <div className="w-full bg-[#131313]/90 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.9),0_0_30px_rgba(225,6,0,0.06)] p-5 sm:p-6 xl:p-7 relative overflow-hidden">
            {/* Hairline Crimson Horizon Edge Accent */}
            <div className="absolute -top-[1px] left-8 right-8 h-[1.5px] bg-gradient-to-r from-transparent via-[#E10600] to-transparent opacity-80" />

            {/* Header Title & Subtitle */}
            {resolvedTitle && (
              <div className="text-center mb-3 sm:mb-4">
                <h2 className="font-brand text-lg sm:text-xl font-bold tracking-wider text-white uppercase">
                  {resolvedTitle}
                </h2>
                {resolvedSubtitle && (
                  <p className="mt-1 text-xs text-neutral-400 leading-relaxed max-w-xs mx-auto">
                    {resolvedSubtitle}
                  </p>
                )}
              </div>
            )}

            {/* Form Content (Clerk or Custom Form) */}
            <div className="w-full flex justify-center">
              {children}
            </div>
          </div>
        </div>

        {/* Bottom Compliance & Security Assurance */}
        <div className="relative z-10 text-center text-xs text-neutral-500 pt-2 shrink-0">
          <div className="flex items-center justify-center gap-1.5 mb-1 text-neutral-400">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E10600]" />
            <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider">256-Bit SSL Encrypted • India DPDP Act Compliant</span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-neutral-500">
            By continuing, you agree to the{' '}
            <Link to="/terms" className="text-neutral-400 hover:text-white underline underline-offset-2 transition-colors">Terms of Service</Link>{' '}
            and{' '}
            <Link to="/privacy-policy" className="text-neutral-400 hover:text-white underline underline-offset-2 transition-colors">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
