import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import {
  ArrowRight,
  Check,
  Dumbbell,
  Shield,
  Trophy,
  Flame,
  TrendingUp,
  ChevronRight,
  Activity,
} from 'lucide-react';

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();

  const [sampleSets, setSampleSets] = useState([
    { set: 1, weight: 130, reps: 5, rpe: '7.5', done: true },
    { set: 2, weight: 140, reps: 5, rpe: '8.0', done: true },
    { set: 3, weight: 145, reps: 5, rpe: '8.5', done: false },
  ]);

  const toggleSampleSet = (setNum) => {
    setSampleSets((prev) =>
      prev.map((s) => (s.set === setNum ? { ...s, done: !s.done } : s))
    );
  };

  const totalVolume = sampleSets
    .filter((s) => s.done)
    .reduce((acc, s) => acc + s.weight * s.reps, 0);

  const ranks = [
    { level: '01', name: 'Trainee', xp: '0 – 989 XP', focus: 'Exercise codex & offline-safe set logger', color: '#94A3B8' },
    { level: '02', name: 'Bronze', xp: '990 – 1,979 XP', focus: 'Custom routines & automated PR tracking', color: '#CD7F32' },
    { level: '03', name: 'Silver', xp: '1,980 – 2,969 XP', focus: 'Public athlete card & global leaderboards', color: '#E2E8F0' },
    { level: '04', name: 'Gold', xp: '2,970 – 3,959 XP', focus: 'Open gym tournaments & video verification', color: '#FACC15' },
    { level: '05', name: 'Platinum', xp: '3,960 – 4,949 XP', focus: 'Overload analytics & team rosters', color: '#38BDF8' },
    { level: '06', name: 'Diamond', xp: '4,950 – 5,939 XP', focus: 'Private club challenges & strength curves', color: '#A855F7' },
    { level: '07', name: 'Grim Reaper', xp: '5,940 – 7,440 XP', focus: 'Unlocks 7-tier Blood Ascendance ladder', color: '#E10600' },
  ];

  const capabilities = [
    {
      num: '01',
      icon: Dumbbell,
      title: 'Built for the gym floor',
      desc: '44px+ touch targets, plate calculators, automatic rest timers, and offline-safe logging that syncs when signal returns.',
    },
    {
      num: '02',
      icon: Shield,
      title: 'Verified gym competitions',
      desc: 'Open leaderboards and private club events scored by DOTS and total volume, backed by coach and referee video review.',
    },
    {
      num: '03',
      icon: TrendingUp,
      title: 'Zero streak punishment',
      desc: 'Server-validated PRs and daily training goals, plus Sanctuary of Rest XP so scheduled deloads never hurt your rank.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white selection:bg-[#E10600] selection:text-white font-sans pb-24 lg:pb-0 overflow-x-hidden">
      {/* ── HERO SECTION ── */}
      <section className="relative border-b border-[#1E1E23] overflow-hidden">
        {/* Tactical Grid + Ambient Crimson Spotlight */}
        <div className="absolute inset-0 rr-grid-bg opacity-65 pointer-events-none" />
        <div className="absolute -top-32 right-0 w-[640px] h-[520px] bg-[radial-gradient(circle,rgba(225,6,0,0.14),transparent_65%)] pointer-events-none" />
        <div className="absolute -bottom-40 -left-24 w-[480px] h-[480px] bg-[radial-gradient(circle,rgba(225,6,0,0.07),transparent_70%)] pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-[#16161B] border border-[#2A2A32] mb-6">
                <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-300">
                  Strength Telemetry &amp; Verified Arena
                </span>
              </div>

              <h1 className="font-brand text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-[-0.02em] leading-[1.06] text-white uppercase">
                Every rep counts.
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF3B36] to-[#E10600]">
                  Earn your rank.
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-[17px] text-neutral-400 leading-relaxed max-w-lg">
                Log sets and RPE on the gym floor, track progressive overload and macros, and enter coach-verified leaderboards without losing your streak on rest days.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  to={isSignedIn ? '/dashboard' : '/register'}
                  className="min-h-[48px] px-6 py-3 bg-[#E10600] hover:bg-[#C90500] text-white font-semibold text-sm rounded-[9px] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_28px_-6px_rgba(225,6,0,0.55)] transition-all inline-flex items-center justify-center gap-2 active:scale-[0.985]"
                >
                  <span>{isSignedIn ? 'Open Command Center' : 'Start Training Free'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {!isSignedIn ? (
                  <Link
                    to="/competitions"
                    className="min-h-[48px] px-6 py-3 bg-[#151519] hover:bg-[#1E1E24] border border-[#2C2C34] text-neutral-200 hover:text-white font-semibold text-sm rounded-[9px] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <Trophy className="w-4 h-4 text-[#E10600]" />
                    <span>Explore Arena</span>
                  </Link>
                ) : (
                  <Link
                    to="/workouts"
                    className="min-h-[48px] px-6 py-3 bg-[#151519] hover:bg-[#1E1E24] border border-[#2C2C34] text-neutral-200 hover:text-white font-semibold text-sm rounded-[9px] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <Dumbbell className="w-4 h-4 text-[#E10600]" />
                    <span>Log Workout</span>
                  </Link>
                )}
              </div>

              {/* Telemetry Micro-Stats */}
              <div className="mt-10 pt-6 border-t border-[#222228] grid grid-cols-3 gap-4 max-w-md">
                <div>
                  <div className="font-brand text-xl sm:text-2xl font-bold text-white tabular-nums">7</div>
                  <div className="text-[11px] text-neutral-500 uppercase tracking-wider mt-0.5">Reaper Ranks</div>
                </div>
                <div>
                  <div className="font-brand text-xl sm:text-2xl font-bold text-white tabular-nums">4</div>
                  <div className="text-[11px] text-neutral-500 uppercase tracking-wider mt-0.5">Scoring Modes</div>
                </div>
                <div>
                  <div className="font-brand text-xl sm:text-2xl font-bold text-[#E10600] tabular-nums">100%</div>
                  <div className="text-[11px] text-neutral-500 uppercase tracking-wider mt-0.5">Ref Verified</div>
                </div>
              </div>
            </div>

            {/* Right Interactive Live Session Preview */}
            <div className="lg:col-span-6">
              <div className="relative rounded-[14px] bg-gradient-to-b from-[#1A1A1F] to-[#111114] border border-[#2B2B33] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85),0_0_40px_-10px_rgba(225,6,0,0.14)] overflow-hidden">
                {/* Top Red Accent Line */}
                <div className="h-[2px] w-full bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-transparent" />

                {/* Mock Window Header */}
                <div className="px-4 sm:px-5 py-3.5 border-b border-[#222228] flex items-center justify-between text-xs bg-[#121215]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
                    <span className="font-semibold text-white">Lower Body · Strength</span>
                    <span className="hidden sm:inline-block px-2 py-0.5 rounded-[4px] bg-[#E10600]/12 border border-[#E10600]/30 text-[10px] font-semibold text-[#FF5752] uppercase tracking-wider">
                      Live
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-neutral-400 tabular-nums">
                    <Activity className="w-3.5 h-3.5 text-[#E10600]" />
                    <span>Rest 01:24</span>
                  </div>
                </div>

                <div className="p-4 sm:p-6">
                  <div className="flex items-baseline justify-between mb-4">
                    <div>
                      <h2 className="text-base font-bold text-white tracking-tight">Barbell Back Squat</h2>
                      <p className="text-xs text-neutral-400 mt-0.5">Target: 3 × 5 · Last session 140 kg</p>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-neutral-500">Logged Vol</div>
                      <div className="font-mono text-sm font-bold text-white tabular-nums">
                        {totalVolume.toLocaleString()} kg
                      </div>
                    </div>
                  </div>

                  <div className="border border-[#24242A] rounded-[10px] overflow-hidden bg-[#0C0C0E]">
                    <div className="grid grid-cols-12 px-3.5 py-2.5 bg-[#131317] text-[10px] font-bold text-neutral-500 uppercase tracking-wider border-b border-[#202026]">
                      <div className="col-span-2">Set</div>
                      <div className="col-span-3">KG</div>
                      <div className="col-span-3">Reps</div>
                      <div className="col-span-2">RPE</div>
                      <div className="col-span-2 text-right">Log</div>
                    </div>
                    <div className="divide-y divide-[#1B1B20]">
                      {sampleSets.map((row) => (
                        <button
                          key={row.set}
                          type="button"
                          onClick={() => toggleSampleSet(row.set)}
                          className={`w-full text-left grid grid-cols-12 items-center px-3.5 py-3 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                            row.done
                              ? 'bg-[#17171C] text-neutral-300'
                              : 'text-white hover:bg-white/[0.02]'
                          }`}
                        >
                          <div className="col-span-2 text-neutral-500 font-semibold">0{row.set}</div>
                          <div className="col-span-3 font-semibold text-white">{row.weight}</div>
                          <div className="col-span-3 font-semibold text-white">{row.reps}</div>
                          <div className="col-span-2 text-neutral-400">{row.rpe}</div>
                          <div className="col-span-2 flex justify-end">
                            <span
                              className={`w-6 h-6 rounded-[6px] flex items-center justify-center transition-all ${
                                row.done
                                  ? 'bg-[#E10600] text-white shadow-[0_0_12px_rgba(225,6,0,0.45)]'
                                  : 'border border-[#34343D] bg-[#0B0B0B] hover:border-[#E10600]/60'
                              }`}
                            >
                              {row.done && <Check className="w-3.5 h-3.5" />}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-[11px] text-neutral-500">
                    <span>Tap any set row to preview live logging</span>
                    <span className="text-emerald-400 font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Offline-safe sync
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CAPABILITIES BENTO ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-2xl mb-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E10600] mb-2">
            Engineered For Lifters
          </p>
          <h2 className="font-brand text-2xl sm:text-3xl font-bold text-white uppercase tracking-[-0.02em]">
            Precision tools. Zero fluff.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.num}
                className="reaper-card p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-10 h-10 rounded-[9px] bg-[#E10600]/12 border border-[#E10600]/30 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#E10600]" />
                    </div>
                    <span className="font-mono text-xs font-bold text-neutral-600">{cap.num}</span>
                  </div>
                  <h3 className="font-brand text-base font-bold text-white uppercase tracking-tight">
                    {cap.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-neutral-400 leading-relaxed">
                    {cap.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── RANK PROGRESSION LADDER ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 border-t border-[#1E1E23]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E10600] mb-2">
              Competitive Hierarchy
            </p>
            <h2 className="font-brand text-2xl sm:text-3xl font-bold text-white uppercase tracking-[-0.02em]">
              Rank progression
            </h2>
            <p className="mt-2 text-sm text-neutral-400">
              Seven tiers from Trainee to Grim Reaper (7,440 XP), followed by the 7-tier Blood Ascendance ladder.
            </p>
          </div>
          <Link
            to="/leaderboards"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-300 hover:text-white transition-colors"
          >
            <span>View Global Ranks</span>
            <ChevronRight className="w-4 h-4 text-[#E10600]" />
          </Link>
        </div>

        <div className="rounded-[12px] border border-[#24242A] bg-[#111114] divide-y divide-[#1D1D22] overflow-hidden">
          {ranks.map((r) => (
            <div
              key={r.level}
              className="px-4 sm:px-6 py-4 grid grid-cols-12 items-center gap-3 text-sm hover:bg-white/[0.02] transition-colors"
            >
              <div className="col-span-2 sm:col-span-1 font-mono text-xs text-neutral-500 tabular-nums">
                {r.level}
              </div>
              <div className="col-span-5 sm:col-span-3 flex items-center gap-2.5 font-semibold text-white">
                <span
                  className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                  style={{ backgroundColor: r.color }}
                />
                <span>{r.name}</span>
              </div>
              <div className="col-span-5 sm:col-span-3 font-mono text-xs text-neutral-400 tabular-nums text-right sm:text-left">
                {r.xp}
              </div>
              <div className="col-span-12 sm:col-span-5 text-xs text-neutral-400">
                {r.focus}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CLOSING CTA ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#1C1C22] via-[#141418] to-[#0E0E11] border border-[#2C2C34] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-transparent" />
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FF4D47] mb-2">
              <Flame className="w-4 h-4 text-[#E10600]" />
              <span>Ready to step onto the platform?</span>
            </div>
            <h2 className="font-brand text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
              Show your strength.
            </h2>
            <p className="mt-2 text-sm text-neutral-400">
              Create your athlete profile in 60 seconds and start logging verified sets today.
            </p>
          </div>
          <Link
            to={isSignedIn ? '/dashboard' : '/register'}
            className="min-h-[48px] px-6 py-3 bg-[#E10600] hover:bg-[#C90500] text-white font-semibold text-sm rounded-[9px] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_28px_-6px_rgba(225,6,0,0.55)] transition-all inline-flex items-center justify-center gap-2 shrink-0"
          >
            <span>{isSignedIn ? 'Go to Dashboard' : 'Create Free Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-[#1E1E23] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-3">
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="96"
              height="24"
              className="h-3.5 w-auto object-contain opacity-80"
            />
            <span className="pl-3 border-l border-[#24242A]">© 2026 RepReaper Inc.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-white transition-colors">About</Link>
            <Link to="/competitions" className="hover:text-white transition-colors">Arena</Link>
            <Link to="/leaderboards" className="hover:text-white transition-colors">Leaderboards</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky CTA */}
      {!isSignedIn && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-[#0B0B0B]/95 backdrop-blur-xl border-t border-white/[0.08] safe-area-inset-bottom">
          <Link
            to="/register"
            className="w-full min-h-[46px] px-5 py-2.5 bg-[#E10600] active:bg-[#C40500] text-white font-semibold text-sm rounded-[9px] shadow-[0_8px_20px_-4px_rgba(225,6,0,0.5)] transition-colors flex items-center justify-center gap-2"
          >
            <span>Start Training Free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
