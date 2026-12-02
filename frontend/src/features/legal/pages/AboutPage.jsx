import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-app text-ink py-8 sm:py-12 px-4 sm:px-6 lg:px-8 pb-28 font-sans">
      <div className="max-w-4xl mx-auto space-y-10">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <Link
            to="/"
            className="text-sm font-medium text-ink-2 hover:text-ink inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            About RepReaper
          </h1>
          <p className="text-base text-ink-2 leading-relaxed max-w-2xl">
            RepReaper is a strength training log, nutrition tracker, and verified gym competition platform built for lifters and coaches who want clear data without distractions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border-t border-line pt-5 space-y-2">
            <div className="text-xs font-semibold text-brand-ink tabular-nums">01</div>
            <h3 className="font-semibold text-base text-ink">
              Progressive overload
            </h3>
            <p className="text-sm text-ink-2 leading-relaxed">
              Track estimated 1RM, total volume per exercise, and clear targets for your next workout.
            </p>
          </div>

          <div className="border-t border-line pt-5 space-y-2">
            <div className="text-xs font-semibold text-brand-ink tabular-nums">02</div>
            <h3 className="font-semibold text-base text-ink">
              Verified competitions
            </h3>
            <p className="text-sm text-ink-2 leading-relaxed">
              Open leaderboards and private gym events scored by volume or DOTS with referee video review.
            </p>
          </div>

          <div className="border-t border-line pt-5 space-y-2">
            <div className="text-xs font-semibold text-brand-ink tabular-nums">03</div>
            <h3 className="font-semibold text-base text-ink">
              Privacy &amp; recovery first
            </h3>
            <p className="text-sm text-ink-2 leading-relaxed">
              Rest days are rewarded instead of penalized, and under-18 accounts stay private by default.
            </p>
          </div>
        </div>

        <section className="bg-surface border border-line rounded-xl p-6 sm:p-8 space-y-4 shadow-[var(--shadow-card)]">
          <h2 className="text-lg font-semibold text-ink border-b border-line pb-3">
            What we focus on
          </h2>

          <div className="divide-y divide-line text-sm">
            {[
              {
                title: 'Fast gym-floor logging',
                desc: 'Large touch inputs, built-in rest timers, plate calculator, and offline-safe drafts.',
              },
              {
                title: 'Data privacy & DPDP compliance',
                desc: 'Compliant with India DPDP Act 2023 and GDPR. Private-by-default minor shielding and zero third-party ad tracking.',
              },
              {
                title: 'Fair progression',
                desc: 'XP and rank tiers reward consistent training over time rather than punishing missed days.',
              },
            ].map((item) => (
              <div key={item.title} className="py-3.5 first:pt-1 last:pb-1">
                <strong className="text-ink font-semibold">{item.title}</strong>
                <p className="text-ink-2 mt-0.5 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="bg-surface border border-line rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-card)]">
          <div>
            <h3 className="font-semibold text-ink text-lg">
              Ready to get started?
            </h3>
            <p className="text-sm text-ink-2 mt-1">
              Log your first workout or set your daily nutrition targets.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
