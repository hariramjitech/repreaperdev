import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/useAuthContext';
import {
  ArrowRight,
  Dumbbell,
  TrendingUp,
  Sparkles,
  Utensils,
  Shield,
  Activity,
  Flame,
  Droplets,
  Trophy,
} from 'lucide-react';
import BrandLogo from '../../../components/shared/BrandLogo';
import ThemeToggle from '../../../components/shared/ThemeToggle';
import HeroVectorIllustration from '../components/HeroVectorIllustration';
import {
  LANDING_RANK_SUMMARY,
  BLOOD_RANK_TIERS,
} from '../../../constants/progression';

const MARQUEE_ITEMS = [
  'Zero Ads · Zero Fluff',
  'RPE & Drop Sets',
  'Plate Math in Seconds',
  'Est. 1RM Overload Curves',
  '3D Muscle Targeting',
  'Desi & Global Macros',
  'Rest Timer Chimes',
  '42 Earned Badges',
  'Offline Basement-Gym Mode',
];

function useCountUp(target, duration = 1100) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return value;
}

function useRevealOnScroll() {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, revealed];
}

const RevealBlock = ({ children, className = '', delayMs = 0 }) => {
  const [ref, revealed] = useRevealOnScroll();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`rr-reveal ${revealed ? 'rr-revealed' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();
  const [rankTab, setRankTab] = useState('XP'); // 'XP' | 'BLOOD' | 'PARAGON'

  const exerciseCount = useCountUp(2800, 1150);
  const foodCount = useCountUp(1800, 1250);
  const badgeCount = useCountUp(42, 950);

  const features = [
    {
      icon: Dumbbell,
      title: 'Fast between sets',
      desc: '+/- weight steppers, instant plate math, rest timer chimes, and offline-safe logging when gym Wi-Fi dies.',
    },
    {
      icon: Activity,
      title: 'Hit the exact muscle',
      desc: 'Tap any muscle front or back on the 3D anatomy map to filter 2,800+ lifts with form loops and video cues.',
    },
    {
      icon: TrendingUp,
      title: 'No guessing on overload',
      desc: 'Watch your Est. 1RM climb, track session tonnage, and get exact +2.5 kg or +1 rep targets.',
    },
    {
      icon: Sparkles,
      title: 'Brutal post-session breakdown',
      desc: 'Gemini analyzes your working sets, weak points, and next push—plus 42 earned Warrior Badges.',
    },
    {
      icon: Utensils,
      title: 'Cut & bulk macros without pain',
      desc: '1,800+ Indian & global foods. Search "normal dosa", "paneer", or "dal" and log in two taps.',
    },
    {
      icon: Shield,
      title: 'Rest days keep your streak alive',
      desc: 'Check into the Sanctuary of Rest to protect consistency and keep climbing after Max XP.',
    },
  ];

  return (
    <div className="min-h-screen bg-app text-ink font-sans pb-24 lg:pb-0 overflow-x-hidden">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-30 bg-surface/85 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center shrink-0 group">
            <BrandLogo iconSize={24} wordmarkClassName="h-6 transition-transform duration-300 group-hover:scale-[1.02]" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            {isSignedIn ? (
              <Link
                to="/dashboard"
                className="rr-btn-shimmer min-h-[38px] px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center gap-1.5 shadow-[var(--shadow-brand)]"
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
                  className="rr-btn-shimmer min-h-[38px] px-3.5 sm:px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center shadow-[var(--shadow-brand)]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative border-b border-line overflow-hidden">
        {/* Subtle animated grid & crimson aura */}
        <div className="pointer-events-none absolute inset-0 rr-hero-grid opacity-45" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 right-[-10%] w-[520px] h-[520px] rounded-full blur-3xl rr-aura-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(225, 6, 0, 0.22) 0%, rgba(225, 6, 0, 0.05) 45%, transparent 72%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 left-[-8%] w-[380px] h-[380px] rounded-full blur-3xl opacity-50"
          style={{
            background:
              'radial-gradient(circle, rgba(225, 6, 0, 0.12) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5">
              <p
                className="rr-fade-up text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-brand-ink"
                style={{ animationDelay: '40ms' }}
              >
                No fluff · Raw iron · Every rep counted
              </p>

              <h1
                className="rr-fade-up font-display text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.06] text-ink"
                style={{ animationDelay: '120ms' }}
              >
                Chalk up.
                <br />
                <span className="bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-[#E10600] bg-clip-text text-transparent">
                  Break every PR.
                </span>
              </h1>

              <p
                className="rr-fade-up text-sm sm:text-[17px] text-ink-2 leading-relaxed max-w-lg"
                style={{ animationDelay: '200ms' }}
              >
                Built for lifters who actually train to failure. Log heavy sets in seconds, track real progressive overload, dial in your cut or bulk macros, and grind from Trainee to Ascended Blood God.
              </p>

              <div
                className="rr-fade-up pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                style={{ animationDelay: '280ms' }}
              >
                <Link
                  to={isSignedIn ? '/dashboard' : '/register'}
                  className="rr-btn-shimmer group min-h-[46px] px-6 py-3 bg-brand hover:bg-brand-hover text-white font-semibold text-sm rounded-lg transition-all inline-flex items-center justify-center gap-2 shadow-[var(--shadow-brand)] hover:-translate-y-0.5"
                >
                  <span>{isSignedIn ? 'Open Dashboard' : 'Start training free'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                {!isSignedIn && (
                  <Link
                    to="/login"
                    className="min-h-[46px] px-6 py-3 bg-surface/90 hover:bg-surface-2 border border-line-strong text-ink font-semibold text-sm rounded-lg transition-all inline-flex items-center justify-center hover:-translate-y-0.5"
                  >
                    Sign in
                  </Link>
                )}
              </div>

              {/* Animated KPI Counters */}
              <div
                className="rr-fade-up grid grid-cols-3 gap-3 pt-4 max-w-md border-t border-line"
                style={{ animationDelay: '360ms' }}
              >
                <div className="group">
                  <div className="text-lg sm:text-2xl font-bold text-ink tabular-nums">
                    {exerciseCount.toLocaleString()}+
                  </div>
                  <div className="text-[11px] text-muted">Exercises &amp; demos</div>
                </div>
                <div className="group">
                  <div className="text-lg sm:text-2xl font-bold text-ink tabular-nums">
                    {foodCount.toLocaleString()}+
                  </div>
                  <div className="text-[11px] text-muted">AI-searchable foods</div>
                </div>
                <div className="group">
                  <div className="text-lg sm:text-2xl font-bold text-brand tabular-nums">
                    {badgeCount}
                  </div>
                  <div className="text-[11px] text-muted">Warrior badges</div>
                </div>
              </div>
            </div>

            {/* Animated Vector Highlight Illustration */}
            <div className="lg:col-span-6 relative rr-fade-up" style={{ animationDelay: '220ms' }}>
              <HeroVectorIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Scrolling Feature Ticker */}
      <div className="border-b border-line bg-surface/60 py-3 overflow-hidden rr-marquee-wrap">
        <div className="rr-marquee-track flex items-center gap-8 text-xs font-medium text-ink-2">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <div key={`${item}-${idx}`} className="flex items-center gap-2.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
              <span className="whitespace-nowrap">{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 6-Pillar Feature Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <RevealBlock className="mb-8 sm:mb-10 max-w-2xl">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-brand-ink mb-2">
            Built for the gym floor
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Zero bloat. Just the tools that add weight to the bar.
          </h2>
        </RevealBlock>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {features.map((f, idx) => {
            const Icon = f.icon;
            return (
              <RevealBlock key={f.title} delayMs={idx * 70}>
                <div className="group relative h-full p-5 rounded-xl bg-surface border border-line hover:border-brand/45 transition-all duration-300 space-y-3 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-1 overflow-hidden">
                  {/* Top accent bar slide-in on hover */}
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-brand via-[#FF5C54] to-brand scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />

                  <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                    <Icon className="w-4 h-4" />
                  </div>

                  <h3 className="text-base font-semibold text-ink group-hover:text-brand-ink transition-colors">
                    {f.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">{f.desc}</p>
                </div>
              </RevealBlock>
            );
          })}
        </div>
      </section>

      {/* 3-Stage Progression Ladder Showcase */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-line">
        <RevealBlock>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                No level caps. Ever.
              </h2>
              <p className="text-xs sm:text-sm text-ink-2 mt-1 max-w-xl">
                Grind 7 Mortal Ranks to 7,440 XP, bleed through 7 Blood Tiers, and keep stacking Eternal Paragon forever.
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
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    rankTab === t.id
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {rankTab === 'XP' && (
            <div
              key="tab-xp"
              className="rr-fade-up rounded-xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]"
            >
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
                    className="px-4 sm:px-6 py-3.5 grid grid-cols-12 items-center gap-2 sm:gap-3 text-sm hover:bg-surface-2/60 transition-colors"
                  >
                    <div className="col-span-2 sm:col-span-1 text-xs font-medium text-muted tabular-nums">
                      {r.level}
                    </div>
                    <div className="col-span-5 sm:col-span-3 flex items-center gap-2 font-semibold text-ink text-xs sm:text-sm">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0 shadow-sm"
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
            <div
              key="tab-blood"
              className="rr-fade-up rounded-xl border border-line bg-surface overflow-hidden shadow-[var(--shadow-card)]"
            >
              <div className="px-5 py-3.5 bg-surface-2 border-b border-line text-xs text-ink-2 flex items-center gap-2">
                <Droplets className="w-4 h-4 text-brand shrink-0" />
                <span>
                  Unlocks automatically at 7,440 XP — all workouts, quests &amp; rest days convert 1:1 into Blood Essence.
                </span>
              </div>
              <div className="divide-y divide-line">
                {BLOOD_RANK_TIERS.map((b) => (
                  <div
                    key={b.id}
                    className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm hover:bg-surface-2/60 transition-colors"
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
            <div
              key="tab-paragon"
              className="rr-fade-up rounded-xl border border-[var(--accent-border)] bg-surface p-6 sm:p-8 space-y-5 shadow-[var(--shadow-card)] relative overflow-hidden"
            >
              <div
                className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full blur-3xl opacity-40"
                style={{ background: 'radial-gradient(circle, rgba(225, 6, 0, 0.25), transparent 70%)' }}
                aria-hidden="true"
              />
              <div className="relative space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-ink">
                  <Sparkles className="w-4 h-4" />
                  <span>Post-7,000 Blood Endgame</span>
                </div>
                <h3 className="text-xl font-bold text-ink">Eternal Paragon Tiers</h3>
                <p className="text-sm text-ink-2 max-w-2xl leading-relaxed">
                  Once you conquer all 7 Mortal Ranks (7,440 XP) and all 7 Blood Tiers (7,000 Blood), every workout, personal record, daily goal, and rest-day check-in continues granting 1:1 Paragon Essence — awarding a new Eternal Paragon Tier every 1,000 Essence alongside Mythic Warrior Badges.
                </p>
              </div>

              <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {[
                  { tier: 'Paragon I', req: '1,000 Essence', icon: Flame },
                  { tier: 'Paragon V', req: '5,000 Essence', icon: Trophy },
                  { tier: 'Paragon ∞', req: 'Every +1,000 Essence', icon: Sparkles },
                ].map((p) => {
                  const PIcon = p.icon;
                  return (
                    <div
                      key={p.tier}
                      className="rounded-lg bg-surface-2/80 border border-line px-4 py-3 flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-md bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand flex items-center justify-center shrink-0">
                        <PIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-ink">{p.tier}</div>
                        <div className="text-[11px] font-mono text-muted">{p.req}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </RevealBlock>
      </section>

      {/* Bottom Conversion CTA Banner */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
        <RevealBlock>
          <div className="relative rounded-2xl border border-line-strong bg-surface-2 p-7 sm:p-10 overflow-hidden shadow-[var(--shadow-elevated)]">
            <div
              className="pointer-events-none absolute -right-12 -top-12 w-72 h-72 rounded-full blur-3xl rr-aura-pulse"
              style={{ background: 'radial-gradient(circle, rgba(225, 6, 0, 0.24), transparent 70%)' }}
              aria-hidden="true"
            />
            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-brand-ink">
                  <Flame className="w-3.5 h-3.5" />
                  <span>Bar&apos;s loaded</span>
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                  Your turn to put the work in.
                </h2>
                <p className="text-xs sm:text-sm text-ink-2">
                  Free to log, works offline in basement gyms, and tracks every kilo you move.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Link
                  to={isSignedIn ? '/dashboard' : '/register'}
                  className="rr-btn-shimmer group min-h-[46px] px-6 py-3 bg-brand hover:bg-brand-hover text-white font-semibold text-sm rounded-lg transition-all inline-flex items-center justify-center gap-2 shadow-[var(--shadow-brand)] hover:-translate-y-0.5"
                >
                  <span>{isSignedIn ? 'Go to Dashboard' : 'Create free account'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-line py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-3">
            <BrandLogo showWordmark iconSize={18} wordmarkClassName="h-4 opacity-80" />
            <span className="pl-3 border-l border-line">© 2026 RepReaper Inc.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/terms" className="hover:text-ink transition-colors">
              Terms
            </Link>
            <Link to="/privacy-policy" className="hover:text-ink transition-colors">
              Privacy
            </Link>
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
            className="rr-btn-shimmer w-full min-h-[46px] px-5 py-2.5 bg-brand hover:bg-brand-hover text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 shadow-[var(--shadow-brand)]"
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
