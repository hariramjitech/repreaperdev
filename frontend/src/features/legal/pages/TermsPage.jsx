import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-[#E10600] selection:text-white">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#E10600]" />
          <span>Back to Home</span>
        </Link>

        <div className="space-y-3 border-b border-white/10 pb-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#E10600]" />
            <span className="text-xs font-mono uppercase tracking-widest text-[#E10600] font-bold">
              Legal & Compliance
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-brand font-black text-white tracking-tight">
            TERMS OF SERVICE
          </h1>
          <p className="text-xs text-neutral-400">
            Last Updated: November 2026 • RepReaper Elite Athletic System
          </p>
        </div>

        <div className="space-y-6 text-sm text-neutral-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white font-brand">1. Acceptance of Terms</h2>
            <p>
              By accessing and using RepReaper, you agree to comply with and be bound by these Terms of Service. If you do not agree to these terms, you must discontinue use immediately.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white font-brand">2. Health & Physical Safety Disclaimer</h2>
            <p>
              RepReaper provides workout telemetry, progressive overload calculations, and nutrition recommendations for informational purposes only. Consult a physician before undertaking strenuous physical exertion. Weightlifting carries inherent physical risks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white font-brand">3. Account Integrity & Fair Play</h2>
            <p>
              Athletes participating in tournaments and competitions must submit authentic lifting videos without unauthorized video tampering. Any account found falsifying weight or rep metrics may be disqualified.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white font-brand">4. Protection of Minors</h2>
            <p>
              In accordance with DPDP regulations, accounts under age 18 are maintained with private-by-default visibility.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
