import React from 'react';
import { Award, Flame, Shield, TrendingUp } from 'lucide-react';

/**
 * Custom theme-aware animated SVG hero illustration for RepReaper.
 * Depicts an Olympic barbell centerpiece, rotating HUD rings,
 * rising progressive-overload 1RM curve, and floating telemetry highlights.
 */
export const HeroVectorIllustration = () => {
  return (
    <div className="relative w-full max-w-[540px] mx-auto select-none">
      {/* Ambient Reaper Red Glow */}
      <div
        className="pointer-events-none absolute inset-6 rounded-full blur-3xl rr-aura-pulse"
        style={{
          background:
            'radial-gradient(circle, rgba(225, 6, 0, 0.24) 0%, rgba(225, 6, 0, 0.06) 50%, transparent 75%)',
        }}
        aria-hidden="true"
      />

      {/* Main Vector Frame */}
      <div className="relative rounded-2xl border border-line-strong bg-surface/85 backdrop-blur-md p-4 sm:p-6 shadow-[var(--shadow-elevated)] overflow-hidden">
        {/* Subtle inner corner accents */}
        <span className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-brand/60 rounded-tl-sm" />
        <span className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-brand/60 rounded-tr-sm" />
        <span className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-brand/60 rounded-bl-sm" />
        <span className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-brand/60 rounded-br-sm" />

        <svg
          viewBox="0 0 520 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block"
          role="img"
          aria-label="RepReaper strength progression and barbell vector illustration"
        >
          <defs>
            <linearGradient id="rrRedGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E10600" />
              <stop offset="50%" stopColor="#FF5C54" />
              <stop offset="100%" stopColor="#E10600" />
            </linearGradient>

            <linearGradient id="rrAreaGrad" x1="0" y1="150" x2="0" y2="335" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E10600" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#E10600" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rrSteelGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </linearGradient>

            <filter id="rrGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle Background Grid Lines */}
          <g opacity="0.22" stroke="var(--border-strong)" strokeWidth="1">
            <line x1="40" y1="80" x2="480" y2="80" strokeDasharray="4 6" />
            <line x1="40" y1="160" x2="480" y2="160" strokeDasharray="4 6" />
            <line x1="40" y1="240" x2="480" y2="240" strokeDasharray="4 6" />
            <line x1="40" y1="320" x2="480" y2="320" strokeDasharray="4 6" />
          </g>

          {/* Rotating Orbital HUD Rings */}
          <g transform="translate(260 175)">
            <circle
              r="128"
              stroke="var(--border-strong)"
              strokeWidth="1"
              strokeDasharray="6 8"
              opacity="0.7"
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 0 0"
                to="360 0 0"
                dur="36s"
                repeatCount="indefinite"
              />
            </circle>

            <circle
              r="104"
              stroke="url(#rrRedGrad)"
              strokeWidth="2"
              strokeDasharray="52 140 24 140"
              strokeLinecap="round"
              opacity="0.85"
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="360 0 0"
                to="0 0 0"
                dur="20s"
                repeatCount="indefinite"
              />
            </circle>

            <circle
              r="76"
              fill="var(--accent-soft)"
              stroke="var(--accent-border)"
              strokeWidth="1.2"
            />
          </g>

          {/* Rising Progressive Overload 1RM Curve */}
          <path
            d="M 55 325 C 125 320, 165 292, 220 264 C 275 236, 325 228, 380 185 C 415 157, 445 130, 468 106 L 468 335 L 55 335 Z"
            fill="url(#rrAreaGrad)"
          />
          <path
            d="M 55 325 C 125 320, 165 292, 220 264 C 275 236, 325 228, 380 185 C 415 157, 445 130, 468 106"
            stroke="url(#rrRedGrad)"
            strokeWidth="3"
            strokeLinecap="round"
            filter="url(#rrGlow)"
          />

          {/* Overload Curve Milestone Nodes */}
          <g>
            <circle cx="135" cy="308" r="4.5" fill="var(--bg-surface)" stroke="#E10600" strokeWidth="2.5" />
            <circle cx="220" cy="264" r="4.5" fill="var(--bg-surface)" stroke="#E10600" strokeWidth="2.5" />
            <circle cx="380" cy="185" r="5" fill="var(--bg-surface)" stroke="#FF5C54" strokeWidth="2.5" />
            {/* Pulsing Peak PR Node */}
            <circle cx="468" cy="106" r="11" fill="#E10600" opacity="0.22">
              <animate attributeName="r" values="8;16;8" dur="2.4s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.35;0.05;0.35" dur="2.4s" repeatCount="indefinite" />
            </circle>
            <circle cx="468" cy="106" r="5.5" fill="#FF5C54" stroke="#FFFFFF" strokeWidth="2" />
          </g>

          {/* Centerpiece Stylized Olympic Barbell (with gentle float) */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 -4; 0 4; 0 -4"
              dur="4.8s"
              repeatCount="indefinite"
            />

            {/* Main Steel Shaft */}
            <rect x="94" y="170" width="332" height="10" rx="5" fill="url(#rrSteelGrad)" />
            {/* Center Knurling */}
            <rect x="228" y="169" width="64" height="12" rx="2" fill="#27272A" opacity="0.7" />
            <line x1="234" y1="175" x2="286" y2="175" stroke="#E10600" strokeWidth="2" strokeDasharray="3 3" />

            {/* Left Sleeves & Plates */}
            <rect x="114" y="165" width="12" height="20" rx="3" fill="#71717A" />
            <rect x="128" y="128" width="16" height="94" rx="5" fill="#E10600" stroke="#990400" strokeWidth="1.5" />
            <rect x="147" y="138" width="13" height="74" rx="4" fill="#2563EB" stroke="#1D4ED8" strokeWidth="1.5" />
            <rect x="163" y="148" width="10" height="54" rx="3" fill="#EAB308" stroke="#CA8A04" strokeWidth="1.5" />

            {/* Right Sleeves & Plates */}
            <rect x="394" y="165" width="12" height="20" rx="3" fill="#71717A" />
            <rect x="376" y="128" width="16" height="94" rx="5" fill="#E10600" stroke="#990400" strokeWidth="1.5" />
            <rect x="360" y="138" width="13" height="74" rx="4" fill="#2563EB" stroke="#1D4ED8" strokeWidth="1.5" />
            <rect x="347" y="148" width="10" height="54" rx="3" fill="#EAB308" stroke="#CA8A04" strokeWidth="1.5" />

            {/* Plate Highlights */}
            <line x1="133" y1="136" x2="133" y2="214" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
            <line x1="381" y1="136" x2="381" y2="214" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Bottom Axis Baseline */}
          <line x1="48" y1="335" x2="472" y2="335" stroke="var(--border-strong)" strokeWidth="1.5" />
          <text x="54" y="356" fill="var(--text-muted)" fontSize="11" fontFamily="JetBrains Mono, monospace">
            WK 01
          </text>
          <text x="242" y="356" fill="var(--text-muted)" fontSize="11" fontFamily="JetBrains Mono, monospace">
            OVERLOAD
          </text>
          <text x="424" y="356" fill="#FF6B66" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            NEW PR
          </text>
        </svg>

        {/* Floating Vector Highlight Pills */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-2/95 border border-line-strong shadow-[var(--shadow-card)] text-xs font-medium text-ink absolute top-4 left-4 rr-float-slow">
          <TrendingUp className="w-3.5 h-3.5 text-brand" />
          <span>1RM Curve</span>
          <span className="font-mono font-bold text-brand-ink">+12.5%</span>
        </div>

        <div
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-2/95 border border-line-strong shadow-[var(--shadow-card)] text-xs font-medium text-ink absolute top-4 right-4 rr-float-slow"
          style={{ animationDelay: '1.2s' }}
        >
          <Shield className="w-3.5 h-3.5 text-brand" />
          <span>Blood Tier VII</span>
        </div>

        <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-ink-2 font-medium">
            <Flame className="w-3.5 h-3.5 text-brand" />
            <span>Progressive Overload Engine</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-brand-ink font-semibold">
            <Award className="w-3.5 h-3.5 text-brand" />
            <span>42 Warrior Badges · Paragon ∞</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default HeroVectorIllustration;
