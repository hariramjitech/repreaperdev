import React from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Trophy,
  TrendingUp,
  ArrowRight,
  Flame,
  CheckCircle2,
} from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-8 sm:py-12 px-4 sm:px-6 lg:px-8 pb-36 font-sans selection:bg-[#E10600] selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.08),transparent_70%)]" />

      <div className="max-w-4xl mx-auto space-y-8 relative z-10">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <Link
            to="/"
            className="text-xs font-semibold uppercase text-neutral-400 hover:text-white flex items-center gap-2 transition-colors"
          >
            <span>← Back to Sanctuary</span>
          </Link>
          <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-red-950/40 border border-red-500/40 text-[#E10600] font-bold">
            RepReaper Standard
          </span>
        </div>

        {/* Hero Banner */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E10600] animate-pulse" />
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
              Mission & Architectural Philosophy
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black font-brand tracking-tight text-white uppercase">
            STRENGTH WITHOUT GIMMICKS
          </h1>
          <p className="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-2xl">
            RepReaper was forged to replace cartoonish fitness trackers with an uncompromising, high-performance platform engineered for serious lifters, luxury athletic clubs, and competitive tournaments.
          </p>
        </div>

        {/* 3 Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 pt-4">
          <div className="bg-[#141414] border border-white/[0.08] p-5 sm:p-6 rounded-3xl space-y-3 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-red-950/60 border border-red-500/30 flex items-center justify-center text-[#E10600]">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-white font-brand uppercase tracking-wider">
              Mathematical Progressive Overload
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed font-mono">
              Every compound movement is tracked through Brzycki/Epley 1RM estimation, volume load tonnage, and automated micro-loading targets (+2.5kg or +1 rep density).
            </p>
          </div>

          <div className="bg-[#141414] border border-white/[0.08] p-5 sm:p-6 rounded-3xl space-y-3 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-950/60 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-white font-brand uppercase tracking-wider">
              Anti-Cheat Tournament Integrity
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed font-mono">
              Public competitions require referee-verified unedited video submissions. Lift attempts are audited against lockout standards, depth, and DOTS bodyweight ratios.
            </p>
          </div>

          <div className="bg-[#141414] border border-white/[0.08] p-5 sm:p-6 rounded-3xl space-y-3 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-white font-brand uppercase tracking-wider">
              Stealth Luxury & Zero Lag
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed font-mono">
              Obsidian and brushed dark steel aesthetic. No background audio synthesizers, no conversational AI popups, and full sub-50ms offline-first gym responsiveness.
            </p>
          </div>
        </div>

        {/* The RepReaper Standard Comparison */}
        <section className="bg-[#141414] border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="border-b border-white/[0.08] pb-4">
            <h2 className="text-lg sm:text-xl font-bold font-brand text-white uppercase tracking-wider flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#E10600]" />
              The RepReaper Standard vs Mass Market Trackers
            </h2>
          </div>

          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#0B0B0B] border border-white/5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Equinox / Third Space Tier Biomechanics:</strong>
                <p className="text-neutral-400 mt-0.5">
                  Designed for athletes and elite private coaches who demand surgical precision over reps, kg, RPE, and DOTS formulas.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#0B0B0B] border border-white/5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Absolute Data Privacy & Minor Protection:</strong>
                <p className="text-neutral-400 mt-0.5">
                  Full compliance with India DPDP Act 2023 and GDPR. Verifiable parental consent shield for athletes under 18, zero behavioral ad tracking, and absolute data sovereignty.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#0B0B0B] border border-white/5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Crucible Ascension Progression:</strong>
                <p className="text-neutral-400 mt-0.5">
                  7 tiers from Iron to Apex God. Paced strictly to reward sustained physical consistency over years of discipline, not vanity streaks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Action CTA */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-red-950/50 via-[#181818] to-[#121212] border border-[#E10600]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
          <div>
            <h3 className="font-bold text-white text-lg font-brand uppercase tracking-wider">
              Ready to enter the Crucible?
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              Begin your journey. Log your compound movements and calibrate your nutrition.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-950/60 active:scale-95 shrink-0"
          >
            <span>Enter Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

      </div>
    </div>
  );
}
