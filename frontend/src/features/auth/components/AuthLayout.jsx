import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Flame, Trophy, ArrowLeft } from 'lucide-react';

export const AuthLayout = ({
  children,
  title = 'Athlete Sign In',
  subtitle = 'Sign in to track your PRs, claim daily quests, and dominate the leaderboards.'
}) => {
  return (
    <div className="min-h-screen w-full bg-[#0B0B0B] text-[#FFFFFF] flex flex-col lg:flex-row relative overflow-x-hidden selection:bg-[#E10600] selection:text-white font-sans">
      {/* Left Column: Brand Hero Presentation (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 xl:p-16 relative border-r border-[#2E2E2E] bg-gradient-to-b from-[#141414] to-[#0B0B0B]">
        <div>
          {/* Logo Branding — Official Lockup per Brand Guidelines Section 02 */}
          <Link to="/" className="inline-flex items-center gap-3 group">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              width="40"
              height="40"
              className="w-10 h-10 object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="168"
              height="42"
              className="h-7 w-auto object-contain"
            />
          </Link>

          {/* Hero Pitch */}
          <div className="mt-16 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#1F1F1F] border border-[#2E2E2E] text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] mb-6">
              <span className="w-2 h-2 rounded-full bg-[#E10600]" />
              Competitive Fitness RPG
            </div>

            <h1 className="font-brand text-4xl xl:text-5xl font-bold tracking-tight leading-[1.15] text-[#FFFFFF]">
              FORGE IRON.<br />
              <span className="text-[#E10600]">REAP GLORY.</span>
            </h1>

            <p className="mt-6 text-base text-[#A3A3A3] leading-relaxed">
              Step into India's premier gamified strength arena. Log raw barbell volume, complete daily grim quests, and climb through 7 lethal Reaper Ranks from Trainee to Grim Reaper.
            </p>

            {/* Feature Highlights */}
            <div className="mt-10 space-y-3.5">
              <div className="flex items-start gap-3.5 p-3.5 rounded-lg bg-[#1F1F1F] border border-[#2E2E2E]">
                <div className="p-2 rounded-md bg-[#0B0B0B] border border-[#2E2E2E] text-[#FFFFFF]">
                  <Trophy className="w-5 h-5 text-[#FFFFFF]" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#FFFFFF]">Live Arena Competitions</h4>
                  <p className="text-xs text-[#A3A3A3] mt-0.5">Verified referee queues, dynamic leaderboards, and regional tournaments.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-lg bg-[#1F1F1F] border border-[#2E2E2E]">
                <div className="p-2 rounded-md bg-[#0B0B0B] border border-[#2E2E2E] text-[#E10600]">
                  <Flame className="w-5 h-5 text-[#E10600]" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#FFFFFF]">RPG Progression Engine</h4>
                  <p className="text-xs text-[#A3A3A3] mt-0.5">Every set of squats, deadlifts, and bench press earns server-validated XP.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-lg bg-[#1F1F1F] border border-[#2E2E2E]">
                <div className="p-2 rounded-md bg-[#0B0B0B] border border-[#2E2E2E] text-[#FFFFFF]">
                  <ShieldCheck className="w-5 h-5 text-[#FFFFFF]" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#FFFFFF]">Ethical Athlete Progression</h4>
                  <p className="text-xs text-[#A3A3A3] mt-0.5">Non-punitive rest day recovery, zero streak decay, and privacy guarded by default.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Meta */}
        <div className="pt-8 border-t border-[#2E2E2E] text-xs text-[#6B6B6B] flex items-center justify-between">
          <span>RepReaper System v1.0</span>
          <span>© 2026 RepReaper Inc.</span>
        </div>
      </div>

      {/* Right Column: Auth Content & Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-3.5 sm:p-8 lg:p-12 relative z-10">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] hover:text-[#FFFFFF] transition-colors min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Arena
          </Link>

          {/* Mobile brand mark */}
          <div className="lg:hidden flex items-center gap-2.5">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              width="28"
              height="28"
              className="w-7 h-7 object-contain"
            />
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="120"
              height="30"
              className="h-5 w-auto object-contain"
            />
          </div>
        </div>

        {/* Centered Auth Card Container */}
        <div className="w-full max-w-md mx-auto my-auto flex flex-col items-center">
          {title && (
            <div className="text-center mb-6">
              <h2 className="font-brand text-2xl sm:text-3xl font-bold tracking-wide text-[#FFFFFF]">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-2 text-sm text-[#A3A3A3] max-w-sm">
                  {subtitle}
                </p>
              )}
            </div>
          )}

          {/* Children: Clerk SignIn / SignUp / Custom Auth */}
          <div className="w-full flex justify-center">
            {children}
          </div>
        </div>

        {/* Bottom Compliance & Security Assurance */}
        <div className="mt-8 text-center text-xs text-[#6B6B6B]">
          <div className="flex items-center justify-center gap-2 mb-1.5 text-[#A3A3A3]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#A3A3A3]" />
            <span>256-Bit SSL Encrypted • India DPDP Act Compliant</span>
          </div>
          <p>
            By continuing, you agree to the{' '}
            <Link to="/terms" className="text-[#A3A3A3] hover:text-[#FFFFFF] underline underline-offset-2">Terms of Service</Link>{' '}
            and{' '}
            <Link to="/privacy-policy" className="text-[#A3A3A3] hover:text-[#FFFFFF] underline underline-offset-2">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
