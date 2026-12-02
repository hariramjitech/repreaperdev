import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { ArrowRight, Check, Dumbbell, ChevronRight } from 'lucide-react';
import BrandLogo from '../../../components/shared/BrandLogo';
import ThemeToggle from '../../../components/shared/ThemeToggle';
import { LANDING_RANK_SUMMARY } from '../../../constants/progression';

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();

  const [sampleSets, setSampleSets] = useState([
    { set: 1, weight: 130, reps: 5, rpe: '7.5', done: true },
    { set: 2, weight: 140, reps: 5, rpe: '8.0', done: true },
    { set: 3, weight: 145, reps: 5, rpe: '8.5', done: false },
  ]);

  const toggleSampleSet = (setNum) =>
    setSampleSets((prev) => prev.map((s) => (s.set === setNum ? { ...s, done: !s.done } : s)));

  const totalVolume = sampleSets
    .filter((s) => s.done)
    .reduce((acc, s) => acc + s.weight * s.reps, 0);

  const ranks = LANDING_RANK_SUMMARY;

  const pillars = [
    {
      num: '01',
      title: 'Built for the gym floor',
      desc: 'Large touch inputs, barbell plate calculator, rest timer, and offline-safe logging while you train.',
    },
    {
      num: '02',
      title: 'Verified competitions',
      desc: 'Open leaderboards and private gym events scored by DOTS or total volume with video review.',
    },
    {
      num: '03',
      title: 'Rest days protect your rank',
      desc: 'Track personal records, progressive overload, and daily goals with rest-day credit so deload weeks stay on track.',
    },
  ];

  return (
    <div className="min-h-screen bg-app text-ink font-sans pb-24 lg:pb-0 overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center">
            <BrandLogo iconSize={24} wordmarkClassName="h-6" />
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-ink-2">
            <Link to="/competitions" className="hover:text-ink transition-colors">Competitions</Link>
            <Link to="/leaderboards" className="hover:text-ink transition-colors">Leaderboards</Link>
            <Link to="/about" className="hover:text-ink transition-colors">About</Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {isSignedIn ? (
              <Link
                to="/dashboard"
                className="min-h-[38px] px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex text-sm font-medium text-ink-2 hover:text-ink px-3 py-1.5 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="min-h-[38px] px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-lg transition-colors flex items-center"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-14 sm:pb-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-ink-2 mb-5">
                <span className="w-4 h-[2px] bg-brand" />
                <span>Strength · Progression · Competition</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.08] text-ink">
                Every rep counts.
                <br />
                <span className="text-brand">Earn your rank.</span>
              </h1>

              <p className="mt-5 text-base sm:text-[17px] text-ink-2 leading-relaxed max-w-lg">
                Log sets and RPE on the gym floor, track progressive overload and nutrition, and enter verified gym competitions without losing progress on rest days.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  to={isSignedIn ? '/dashboard' : '/register'}
                  className="min-h-[46px] px-6 py-3 bg-brand hover:bg-brand-hover text-white font-semibold text-sm rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>{isSignedIn ? 'Open Dashboard' : 'Start for free'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {!isSignedIn && (
                  <Link
                    to="/login"
                    className="min-h-[46px] px-6 py-3 bg-surface hover:bg-surface-2 border border-line-strong text-ink font-semibold text-sm rounded-lg transition-colors inline-flex items-center justify-center"
                  >
                    Sign in
                  </Link>
                )}
              </div>

              <p className="mt-6 text-xs text-muted">
                No streak penalties · Works offline in the gym · Free to start
              </p>
            </div>

            {/* Interactive Workout Logger Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-line-strong bg-surface overflow-hidden shadow-[var(--shadow-card)]">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-line bg-surface-2">
                  <div className="flex items-center gap-2.5">
                    <Dumbbell className="w-4 h-4 text-brand" />
                    <span className="text-sm font-semibold text-ink">Back Squat</span>
                  </div>
                  <span className="text-xs text-muted">Tap a set to toggle</span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="grid grid-cols-5 gap-3 px-3 text-xs font-medium text-muted mb-1">
                    <span>Set</span>
                    <span className="text-right">kg</span>
                    <span className="text-right">Reps</span>
                    <span className="text-right">RPE</span>
                    <span className="text-right">Done</span>
                  </div>
                  {sampleSets.map((s) => (
                    <button
                      type="button"
                      key={s.set}
                      onClick={() => toggleSampleSet(s.set)}
                      className={`w-full grid grid-cols-5 gap-3 items-center px-3 py-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                        s.done
                          ? 'bg-surface-2 border-line-strong text-ink'
                          : 'bg-app border-line hover:border-line-strong text-ink'
                      }`}
                    >
                      <span className="text-xs font-medium text-muted tabular-nums">{s.set}</span>
                      <span className="text-sm font-bold text-right text-ink tabular-nums">{s.weight}</span>
                      <span className="text-sm font-bold text-right text-ink tabular-nums">{s.reps}</span>
                      <span className="text-xs text-ink-2 text-right tabular-nums">{s.rpe}</span>
                      <div className="flex justify-end">
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            s.done
                              ? 'bg-brand border-brand text-white'
                              : 'bg-surface border-line-strong'
                          }`}
                        >
                          {s.done && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="px-5 py-3.5 border-t border-line bg-surface-2 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-muted">Completed volume</div>
                    <div className="text-lg font-bold text-ink tabular-nums">
                      {totalVolume.toLocaleString()} <span className="text-xs font-medium text-muted">kg</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted">Logged</div>
                    <div className="text-xs font-semibold text-ink-2 tabular-nums">
                      {sampleSets.filter((s) => s.done).length} of 3 sets
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural 3-Pillar Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18">
        <div className="mb-10 max-w-xl">
          <h2 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight">
            Built for consistent lifters
          </h2>
          <p className="mt-2 text-ink-2 text-sm sm:text-base">
            Plan training, track measurable strength gains, and compete fairly without visual noise.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {pillars.map((p) => (
            <div key={p.num} className="border-t border-line pt-5 space-y-2">
              <div className="text-xs font-semibold text-brand-ink tabular-nums">{p.num}</div>
              <h3 className="text-base font-semibold text-ink">{p.title}</h3>
              <p className="text-sm text-ink-2 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Rank ladder */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-line">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight">
              Progression ranks
            </h2>
            <p className="text-sm text-ink-2 mt-1">
              Earn XP from completed sessions and rest-day check-ins.
            </p>
          </div>
          <Link
            to="/leaderboards"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-ink-2 hover:text-ink transition-colors"
          >
            <span>View leaderboards</span>
            <ChevronRight className="w-4 h-4 text-brand" />
          </Link>
        </div>

        <div className="rounded-xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]">
          <div className="hidden sm:grid grid-cols-12 gap-3 px-6 py-3 bg-surface-2 border-b border-line text-xs font-semibold text-muted">
            <div className="col-span-1">Tier</div>
            <div className="col-span-3">Rank</div>
            <div className="col-span-3">XP range</div>
            <div className="col-span-5">Unlocks</div>
          </div>
          <div className="divide-y divide-line">
            {ranks.map((r) => (
              <div
                key={r.level}
                className="px-4 sm:px-6 py-3.5 grid grid-cols-12 items-center gap-3 text-sm hover:bg-surface-2/50 transition-colors"
              >
                <div className="col-span-2 sm:col-span-1 text-xs font-medium text-muted tabular-nums">
                  {r.level}
                </div>
                <div className="col-span-5 sm:col-span-3 flex items-center gap-2.5 font-semibold text-ink">
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: r.colorVar }}
                  />
                  <span>{r.name}</span>
                </div>
                <div className="col-span-5 sm:col-span-3 text-xs font-medium text-ink-2 tabular-nums text-right sm:text-left">
                  {r.xp}
                </div>
                <div className="col-span-12 sm:col-span-5 text-xs text-muted sm:text-ink-2">
                  {r.focus}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-3">
            <BrandLogo showWordmark iconSize={18} wordmarkClassName="h-4 opacity-80" />
            <span className="pl-3 border-l border-line">© 2026 RepReaper Inc.</span>
          </div>
          <div className="flex items-center gap-5">
            {[
              ['/about', 'About'],
              ['/competitions', 'Competitions'],
              ['/leaderboards', 'Leaderboards'],
              ['/terms', 'Terms'],
              ['/privacy-policy', 'Privacy'],
            ].map(([to, label]) => (
              <Link key={to} to={to} className="hover:text-ink transition-colors">{label}</Link>
            ))}
          </div>
        </div>
      </footer>

      {!isSignedIn && (
        <div
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-surface/95 backdrop-blur-md border-t border-line"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))' }}
        >
          <Link
            to="/register"
            className="w-full min-h-[46px] px-5 py-2.5 bg-brand hover:bg-brand-hover text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <span>Start for free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
