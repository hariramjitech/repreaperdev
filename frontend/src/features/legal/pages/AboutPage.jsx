import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Trophy, TrendingUp, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-app text-ink py-8 sm:py-12 px-4 sm:px-6 lg:px-8 pb-28 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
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
          <h1 className="font-brand text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
            About RepReaper
          </h1>
          <p className="text-base text-ink-2 leading-relaxed max-w-2xl">
            RepReaper is a strength training log, nutrition tracker, and verified gym competition platform built for lifters and coaches who want clear data without distractions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <div className="reaper-card p-5 sm:p-6 space-y-3">
            <div className="w-10 h-10 rounded-lg rr-alert-danger flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-brand font-bold text-base text-ink">
              Progressive overload
            </h3>
            <p className="text-sm text-ink-2 leading-relaxed">
              Track estimated 1RM, total volume per exercise, and clear targets for your next workout.
            </p>
          </div>

          <div className="reaper-card p-5 sm:p-6 space-y-3">
            <div className="w-10 h-10 rounded-lg rr-alert-warn flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <h3 className="font-brand font-bold text-base text-ink">
              Verified competitions
            </h3>
            <p className="text-sm text-ink-2 leading-relaxed">
              Open leaderboards and private gym events scored by volume or DOTS with referee video review.
            </p>
          </div>

          <div className="reaper-card p-5 sm:p-6 space-y-3">
            <div className="w-10 h-10 rounded-lg rr-alert-success flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-brand font-bold text-base text-ink">
              Privacy &amp; recovery first
            </h3>
            <p className="text-sm text-ink-2 leading-relaxed">
              Rest days are rewarded instead of penalized, and under-18 accounts stay private by default.
            </p>
          </div>
        </div>

        <section className="reaper-card p-6 sm:p-8 space-y-5">
          <h2 className="font-brand text-lg sm:text-xl font-bold text-ink border-b border-line pb-3">
            What we focus on
          </h2>

          <div className="space-y-3 text-sm">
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
              <div key={item.title} className="flex items-start gap-3 p-3.5 rounded-lg bg-surface-2 border border-line">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-ink font-semibold">{item.title}</strong>
                  <p className="text-ink-2 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="reaper-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-brand font-bold text-ink text-lg">
              Ready to get started?
            </h3>
            <p className="text-sm text-ink-2 mt-1">
              Log your first workout or set your daily nutrition targets.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
