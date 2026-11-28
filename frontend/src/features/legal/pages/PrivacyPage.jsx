import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-app text-ink py-10 sm:py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        <div className="space-y-2 border-b border-line pb-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand">
            <Lock className="w-4 h-4" />
            <span>Privacy</span>
          </div>
          <h1 className="text-3xl font-brand font-bold text-ink">
            Privacy Policy
          </h1>
          <p className="text-xs text-muted">
            Last updated: November 2026
          </p>
        </div>

        <div className="space-y-6 text-sm text-ink-2 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink font-brand">1. Information we collect</h2>
            <p>
              We collect information you provide directly, including your name, email, workout logs, nutrition entries, and timezone so daily caps and training history reset accurately.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink font-brand">2. Data security &amp; storage</h2>
            <p>
              All traffic is encrypted over TLS and protected with role-based access controls. We never sell personal fitness or health data to third parties or advertisers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink font-brand">3. Minor privacy shield</h2>
            <p>
              Accounts for athletes under 18 are kept private from public search and leaderboards by default.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
