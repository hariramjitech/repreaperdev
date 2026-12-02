import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/useAuthContext';
import {
  ArrowRight,
  Check,
  Dumbbell,
  TrendingUp,
  Sparkles,
  Utensils,
  Shield,
  Activity,
  Award,
  Flame,
  Droplets,
} from 'lucide-react';
import BrandLogo from '../../../components/shared/BrandLogo';
import ThemeToggle from '../../../components/shared/ThemeToggle';
import {
  LANDING_RANK_SUMMARY,
  BLOOD_RANK_TIERS,
  calculateSessionXpEstimate,
} from '../../../constants/progression';

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();
  const [rankTab, setRankTab] = useState('XP'); // 'XP' | 'BLOOD' | 'PARAGON'

  const [sampleSets, setSampleSets] = useState([
    { set: 1, weight: 120, reps: 5, rpe: '7.5', done: true },
    { set: 2, weight: 135, reps: 5, rpe: '8.5', done: true },
    { set: 3, weight: 145, reps: 5, rpe: '9.0', done: false },
  ]);

  const toggleSampleSet = (setNum) =>
    setSampleSets((prev) => prev.map((s) => (s.set === setNum ? { ...s, done: !s.done } : s)));

  const doneSets = sampleSets.filter((s) => s.done);
  const totalVolume = doneSets.reduce((acc, s) => acc + s.weight * s.reps, 0);
  const previewXp = calculateSessionXpEstimate({
    completedWorkingSets: doneSets.length,
    effortMultiplier: 1.5,
    newPrCount: doneSets.length === 3 ? 1 : 0,
  });

  const features = [
    {
      icon: Dumbbell,
      title: 'Built for the gym floor',
      desc: 'Fast +/- steppers, plate calculator, rest timer with chimes, and offline-safe autosave.',
    },
    {
      icon: Activity,
      title: '3D Muscle Map & Form Demos',
      desc: 'Tap any muscle front or back to filter 2,800+ exercises with start/end pose loops and video guides.',
    },
    {
      icon: TrendingUp,
      title: 'Progressive Overload Graphs',
      desc: 'Track Estimated 1RM curves, session volume bars, and exact +2.5 kg or +1 rep targets.',
    },
    {
      icon: Sparkles,
      title: 'AI Coach & 42 Warrior Badges',
      desc: 'Finish every session with Gemini AI critique, next-push targets, and badge unlocks.',
    },
    {
      icon: Utensils,
      title: 'Smart Indian & Global Nutrition',
      desc: '1,800+ foods with AI search that matches "normal dosa" or "dhal" to your real database.',
    },
    {
      icon: Shield,
      title: 'Fair XP, Blood & Rest Days',
      desc: 'Protect consistency with Sanctuary of Rest check-ins and keep climbing after Max XP.',
    },
  ];

  return (
    <div className="min-h-screen bg-app text-ink font-sans pb-24 lg:pb-0 overflow-x-hidden">
      {/* Clean Home Header (No Competitions / Leaderboards / About links) */}
      <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center shrink-0">
            <BrandLogo iconSize={24} wordmarkClassName="h-6" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            {isSignedIn ? (
              <Link
                to="/dashboard"
                className="min-h-[38px] px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs sm:text-sm font-medium text-ink-2 hover:text-ink px-2.5 sm:px-3 py-1.5 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="min-h-[38px] px-3.5 sm:px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors flex items-center"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        className="relative border-b border-line"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 55% at 75% 15%, rgba(225, 6, 0, 0.12), transparent 65%)',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-18 pb-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-semibold text-brand-ink">
                <Flame className="w-3.5 h-3.5" />
                <span>Strength · AI Coaching · Progressive Overload</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.08] text-ink">
                Lift heavier.
                <br />
                <span className="text-brand">Earn every rank.</span>
              </h1>

              <p className="text-sm sm:text-[17px] text-ink-2 leading-relaxed max-w-lg">
                Track sets on a distraction-free gym logger, inspect progressive overload graphs, log Indian &amp; global meals with AI search, and unlock 42 Warrior Badges as you ascend from Trainee to Ascended Blood God.
              </p>

              <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  to={isSignedIn ? '/dashboard' : '/register'}
                  className="min-h-[46px] px-6 py-3 bg-brand hover:bg-brand-hover text-white font-semibold text-sm rounded-lg transition-colors inline-flex items-center justify-center gap-2 shadow-[var(--shadow-brand)]"
                >
                  <span>{isSignedIn ? 'Open Dashboard' : 'Start training free'}</span>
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

              <div className="grid grid-cols-3 gap-3 pt-3 max-w-md border-t border-line">
                <div>
                  <div className="text-lg sm:text-xl font-bold text-ink tabular-nums">2,800+</div>
                  <div className="text-[11px] text-muted">Exercises &amp; demos</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-bold text-ink tabular-nums">1,800+</div>
                  <div className="text-[11px] text-muted">AI-searchable foods</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-bold text-brand tabular-nums">42</div>
                  <div className="text-[11px] text-muted">Warrior badges</div>
                </div>
              </div>
            </div>

            {/* Interactive Live Workout + XP + AI Verdict Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-line-strong bg-surface overflow-hidden shadow-[var(--shadow-elevated)]">
                <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-line bg-surface-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-brand/15 border border-brand/30 flex items-center justify-center text-brand shrink-0">
                      <Dumbbell className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink truncate">Barbell Back Squat</div>
                      <div className="text-[11px] text-muted">Tap a set below to simulate</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-surface border border-line text-brand-ink font-semibold shrink-0 tabular-nums">
                    Est. +{previewXp} XP
                  </span>
                </div>

                <div className="p-3.5 sm:p-4 space-y-2">
                  <div className="grid grid-cols-5 gap-2 sm:gap-3 px-3 text-[11px] font-medium text-muted">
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
                      className={`w-full grid grid-cols-5 gap-2 sm:gap-3 items-center px-3 py-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                        s.done
                          ? 'bg-surface-2 border-line-strong text-ink'
                          : 'bg-app border-line hover:border-line-strong text-ink'
                      }`}
                    >
                      <span className="text-xs font-medium text-muted tabular-nums">#{s.set}</span>
                      <span className="text-sm font-bold text-right text-ink tabular-nums">{s.weight}</span>
                      <span className="text-sm font-bold text-right text-ink tabular-nums">{s.reps}</span>
                      <span className="text-xs text-ink-2 text-right tabular-nums">@{s.rpe}</span>
                      <div className="flex justify-end">
                        <div
                          className={`w-6 h-6 rounded-md border flex items-center justify-center transition-colors ${
                            s.done
                              ? 'bg-brand border-brand text-white'
                              : 'bg-surface border-line-strong'
                          }`}
                        >
                          {s.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="px-4 sm:px-5 py-3.5 border-t border-line bg-surface-2 space-y-2.5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] text-muted">Completed volume</div>
                      <div className="text-lg font-bold text-ink tabular-nums">
                        {totalVolume.toLocaleString()} <span className="text-xs font-medium text-muted">kg</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-muted">Progress</div>
                      <div className="text-xs font-semibold text-ink-2 tabular-nums">
                        {doneSets.length} / 3 working sets
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-surface border border-line px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 text-ink-2 truncate">
                      <Award className="w-3.5 h-3.5 text-brand shrink-0" />
                      <span className="truncate">
                        {doneSets.length === 3
                          ? 'Unlocked: 1-Ton Breaker + Record Breaker'
                          : 'Complete Set #3 to trigger PR & badge unlock'}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-brand-ink shrink-0">
                      {doneSets.length === 3 ? '+2.5kg next' : 'Live'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Pillar Feature Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="mb-8 sm:mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-ink mb-2">
            Everything in one place
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Designed for mobile lifters who track every kilo
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-5 rounded-xl bg-surface border border-line hover:border-line-strong transition-colors space-y-2.5 shadow-[var(--shadow-card)]"
              >
                <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-ink">{f.title}</h3>
                <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Stage Progression Ladder Showcase */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Never hit a dead end
            </h2>
            <p className="text-xs sm:text-sm text-ink-2 mt-1 max-w-xl">
              Ascend 7 Mortal Ranks to 7,440 XP, unlock the 7 Blood Ascendance Tiers, and keep scaling infinitely in Eternal Paragon.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-surface-2 border border-line self-start sm:self-auto">
            {[
              { id: 'XP', label: '7 Mortal Ranks' },
              { id: 'BLOOD', label: '7 Blood Tiers' },
              { id: 'PARAGON', label: 'Paragon ∞' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRankTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  rankTab === t.id ? 'bg-brand text-white' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {rankTab === 'XP' && (
          <div className="rounded-xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]">
            <div className="hidden sm:grid grid-cols-12 gap-3 px-6 py-3 bg-surface-2 border-b border-line text-xs font-semibold text-muted">
              <div className="col-span-1">Lv</div>
              <div className="col-span-3">Rank</div>
              <div className="col-span-3">XP range</div>
              <div className="col-span-5">Unlocks</div>
            </div>
            <div className="divide-y divide-line">
              {LANDING_RANK_SUMMARY.map((r) => (
                <div
                  key={r.level}
                  className="px-4 sm:px-6 py-3.5 grid grid-cols-12 items-center gap-2 sm:gap-3 text-sm hover:bg-surface-2/50 transition-colors"
                >
                  <div className="col-span-2 sm:col-span-1 text-xs font-medium text-muted tabular-nums">
                    {r.level}
                  </div>
                  <div className="col-span-5 sm:col-span-3 flex items-center gap-2 font-semibold text-ink text-xs sm:text-sm">
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: r.colorVar }}
                    />
                    <span className="truncate">{r.name}</span>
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
        )}

        {rankTab === 'BLOOD' && (
          <div className="rounded-xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]">
            <div className="px-5 py-3.5 bg-surface-2 border-b border-line text-xs text-ink-2 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-brand shrink-0" />
              <span>Unlocks automatically at 7,440 XP — all workouts, quests &amp; rest days convert 1:1 into Blood Essence.</span>
            </div>
            <div className="divide-y divide-line">
              {BLOOD_RANK_TIERS.map((b) => (
                <div
                  key={b.id}
                  className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-2.5 font-semibold text-ink">
                    <span className="text-xs font-mono text-muted w-8">Lv {b.level}</span>
                    <span className="w-2 h-2 rounded-full bg-brand shrink-0" />
                    <span>{b.name}</span>
                  </div>
                  <span className="text-xs font-mono text-ink-2 tabular-nums">
                    {b.minBlood.toLocaleString()} – {b.maxBlood.toLocaleString()} Blood
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {rankTab === 'PARAGON' && (
          <div className="rounded-xl border border-line bg-surface p-6 sm:p-8 space-y-3 shadow-[var(--shadow-card)]">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-ink">
              <Sparkles className="w-4 h-4" />
              <span>Post-7,000 Blood Endgame</span>
            </div>
            <h3 className="text-xl font-bold text-ink">Eternal Paragon Tiers</h3>
            <p className="text-sm text-ink-2 max-w-2xl leading-relaxed">
              Once you conquer all 7 Mortal Ranks (7,440 XP) and all 7 Blood Tiers (7,000 Blood), every workout, personal record, daily goal, and rest-day check-in continues granting 1:1 Paragon Essence — awarding a new Eternal Paragon Tier every 1,000 Essence alongside Mythic Warrior Badges.
            </p>
          </div>
        )}
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-line py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-3">
            <BrandLogo showWordmark iconSize={18} wordmarkClassName="h-4 opacity-80" />
            <span className="pl-3 border-l border-line">© 2026 RepReaper Inc.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/terms" className="hover:text-ink transition-colors">Terms</Link>
            <Link to="/privacy-policy" className="hover:text-ink transition-colors">Privacy</Link>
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
            <span>Start training free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
