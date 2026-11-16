import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Flame, Trophy, ArrowLeft } from 'lucide-react';

export const AuthLayout = ({ children, title = 'Enter the Crucible', subtitle = 'Access your athlete progression and tournament credentials' }) => {
  return (
    <div className="min-h-screen w-full bg-[#090A0F] text-[#F8FAFC] flex flex-col lg:flex-row relative overflow-x-hidden selection:bg-[#E63946] selection:text-white">
      {/* Ambient background glows */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-[#E63946]/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[#00F5D4]/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Left Column: Brand Hero Presentation (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 xl:p-16 relative border-r border-[#23293B] bg-gradient-to-b from-[#0D0F17] to-[#090A0F]">
        <div>
          {/* Logo Branding */}
          <Link to="/" className="inline-flex items-center gap-3 group">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              className="w-10 h-10 object-contain transition-transform duration-300 group-hover:scale-110 drop-shadow-[0_0_12px_rgba(230,57,70,0.5)]"
            />
            <span className="font-brand text-2xl font-black tracking-widest text-[#F8FAFC]">
              REP<span className="text-[#E63946]">REAPER</span>
            </span>
          </Link>

          {/* Hero Pitch */}
          <div className="mt-20 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E63946]/10 border border-[#E63946]/30 text-[#E63946] text-xs font-semibold uppercase tracking-wider mb-6">
              <Flame className="w-3.5 h-3.5 animate-pulse text-[#E63946]" />
              Competitive Fitness RPG
            </div>

            <h1 className="font-brand text-4xl xl:text-5xl font-black tracking-tight leading-[1.15] text-[#F8FAFC]">
              FORGE IRON.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E63946] via-[#FFD166] to-[#E63946]">
                REAP GLORY.
              </span>
            </h1>

            <p className="mt-6 text-base text-[#94A3B8] leading-relaxed">
              Step into India's premier gamified strength arena. Log raw barbell volume, complete daily grim quests, and climb through 7 lethal Reaper Ranks from Trainee to Grim Reaper.
            </p>

            {/* Feature Highlights */}
            <div className="mt-10 space-y-4">
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-[#12151F] border border-[#23293B]">
                <div className="p-2 rounded-lg bg-[#E63946]/15 text-[#E63946]">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#F8FAFC]">Live Arena Competitions</h4>
                  <p className="text-xs text-[#94A3B8] mt-0.5">Verified referee queues, dynamic leaderboards, and regional tournaments.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-[#12151F] border border-[#23293B]">
                <div className="p-2 rounded-lg bg-[#00F5D4]/15 text-[#00F5D4]">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#F8FAFC]">RPG Progression Engine</h4>
                  <p className="text-xs text-[#94A3B8] mt-0.5">Every set of squats, deadlifts, and bench press earns immutable XP.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-[#12151F] border border-[#23293B]">
                <div className="p-2 rounded-lg bg-[#FFD166]/15 text-[#FFD166]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#F8FAFC]">Ethical Athlete Progression</h4>
                  <p className="text-xs text-[#94A3B8] mt-0.5">Non-punitive rest day recovery, zero streak decay, and privacy guarded.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Meta */}
        <div className="pt-8 border-t border-[#23293B] text-xs text-[#64748B] flex items-center justify-between">
          <span>RepReaper Engineering v1.0.0</span>
          <span>© 2026 RepReaper Inc.</span>
        </div>
      </div>

      {/* Right Column: Auth Content & Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-12 relative z-10">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8] hover:text-[#E63946] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Arena
          </Link>

          {/* Mobile brand mark */}
          <div className="lg:hidden flex items-center gap-2">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper"
              className="w-7 h-7 object-contain"
            />
            <span className="font-brand text-lg font-bold tracking-wider text-[#F8FAFC]">
              REP<span className="text-[#E63946]">REAPER</span>
            </span>
          </div>
        </div>

        {/* Centered Auth Card Container */}
        <div className="w-full max-w-md mx-auto my-auto flex flex-col items-center">
          <div className="text-center mb-8">
            <h2 className="font-brand text-2xl sm:text-3xl font-black tracking-wide text-[#F8FAFC]">
              {title}
            </h2>
            <p className="mt-2 text-sm text-[#94A3B8] max-w-sm">
              {subtitle}
            </p>
          </div>

          {/* Children: Clerk SignIn / SignUp / Custom Auth */}
          <div className="w-full flex justify-center">
            {children}
          </div>
        </div>

        {/* Bottom Compliance & Security Assurance */}
        <div className="mt-8 text-center text-xs text-[#64748B]">
          <div className="flex items-center justify-center gap-2 mb-1 text-[#94A3B8]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00F5D4]" />
            <span>256-Bit SSL Encrypted • India DPDP Act Compliant</span>
          </div>
          <p>
            By continuing, you agree to the{' '}
            <Link to="/terms" className="text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-2">Terms of Service</Link>{' '}
            and{' '}
            <Link to="/privacy-policy" className="text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-2">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
