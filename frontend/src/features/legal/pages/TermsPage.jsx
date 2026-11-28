import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export default function TermsPage() {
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
            <ShieldCheck className="w-4 h-4" />
            <span>Legal</span>
          </div>
          <h1 className="text-3xl font-brand font-bold text-ink">
            Terms of Service
          </h1>
          <p className="text-xs text-muted">
            Last updated: November 2026
          </p>
        </div>

        <div className="space-y-6 text-sm text-ink-2 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink font-brand">1. Acceptance of terms</h2>
            <p>
              By accessing or using RepReaper, you agree to these Terms of Service. If you do not agree, please stop using the service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink font-brand">2. Health &amp; safety disclaimer</h2>
            <p>
              RepReaper provides workout tracking, progressive overload estimates, and nutrition logging for informational purposes only. Consult a physician before starting strenuous training.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink font-brand">3. Fair play in competitions</h2>
            <p>
              Athletes entering competitions must submit unedited lifting videos without tampering. Falsifying weight or rep entries will lead to disqualification.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-ink font-brand">4. Protection of minors</h2>
            <p>
              Under applicable data protection rules including the DPDP Act, accounts for users under 18 remain private by default.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
