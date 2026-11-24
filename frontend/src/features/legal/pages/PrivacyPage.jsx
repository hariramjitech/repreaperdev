import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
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
            <Lock className="w-6 h-6 text-[#E10600]" />
            <span className="text-xs font-mono uppercase tracking-widest text-[#E10600] font-bold">
              Data Privacy & Security
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-brand font-black text-white tracking-tight">
            PRIVACY POLICY
          </h1>
          <p className="text-xs text-neutral-400">
            Last Updated: November 2026 • RepReaper Privacy Standards
          </p>
        </div>

        <div className="space-y-6 text-sm text-neutral-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white font-brand">1. Information We Collect</h2>
            <p>
              We collect information provided directly by you, including your name, email, workout logs, nutrition tracking, and device timezone to provide accurate daily resets and progressive overload telemetry.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white font-brand">2. Data Security & Storage</h2>
            <p>
              All athlete telemetry is transmitted via TLS 1.3 and stored with strict role-based access control. We never sell your personal fitness or health biometric data to third parties or advertising brokers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white font-brand">3. Minor Privacy Shield</h2>
            <p>
              Under-18 accounts are shielded from public search and leaderboards by default to safeguard youth athlete privacy under modern data protection frameworks.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
