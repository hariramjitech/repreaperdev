import React, { useRef, useState } from 'react';

/**
 * Seamless, mouse-interactive vector centerpiece for RepReaper.
 * No card container or borders — blends directly into the hero canvas
 * with cursor-driven 3D parallax depth and a subtle crimson spotlight.
 */
export const HeroVectorIllustration = () => {
  const containerRef = useRef(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1 to 1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1 to 1
    setPointer({ x: nx, y: ny, active: true });
  };

  const handleMouseLeave = () => {
    setPointer({ x: 0, y: 0, active: false });
  };

  const tiltStyle = {
    transform: `perspective(900px) rotateY(${pointer.x * 7}deg) rotateX(${-pointer.y * 6}deg)`,
    transition: pointer.active
      ? 'transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1)'
      : 'transform 500ms cubic-bezier(0.2, 0.8, 0.2, 1)',
  };

  const deepLayerStyle = {
    transform: `translate3d(${pointer.x * -14}px, ${pointer.y * -10}px, 0)`,
    transition: pointer.active ? 'transform 120ms ease-out' : 'transform 500ms ease-out',
  };

  const frontLayerStyle = {
    transform: `translate3d(${pointer.x * 16}px, ${pointer.y * 12}px, 0)`,
    transition: pointer.active ? 'transform 120ms ease-out' : 'transform 500ms ease-out',
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full max-w-[560px] mx-auto select-none cursor-crosshair py-4"
    >
      {/* Cursor-following seamless crimson aura */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full blur-3xl transition-opacity duration-300"
        style={{
          opacity: pointer.active ? 0.95 : 0.65,
          transform: `translate3d(${pointer.x * 28}px, ${pointer.y * 24}px, 0)`,
          background:
            'radial-gradient(circle at 55% 48%, rgba(225, 6, 0, 0.24) 0%, rgba(225, 6, 0, 0.06) 46%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <div style={tiltStyle} className="relative">
        <svg
          viewBox="0 0 540 410"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block overflow-visible"
          role="img"
          aria-label="Interactive RepReaper Olympic barbell and progressive overload vector"
        >
          <defs>
            <linearGradient id="rrIronRed" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E10600" />
              <stop offset="55%" stopColor="#FF4D47" />
              <stop offset="100%" stopColor="#B80500" />
            </linearGradient>

            <linearGradient id="rrOverloadFill" x1="0" y1="120" x2="0" y2="355" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E10600" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#E10600" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="rrBarSteel" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F4F4F5" />
              <stop offset="45%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </linearGradient>

            <filter id="rrCurveGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Back Depth Layer: Subtle Reference Arcs & Ruler Lines */}
          <g style={deepLayerStyle}>
            <circle
              cx="275"
              cy="190"
              r="146"
              stroke="var(--border-strong)"
              strokeWidth="1"
              strokeDasharray="3 9"
              opacity="0.55"
            />
            <circle
              cx="275"
              cy="190"
              r="112"
              stroke="var(--accent-border)"
              strokeWidth="1.2"
              strokeDasharray="44 120"
              strokeLinecap="round"
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 275 190"
                to="360 275 190"
                dur="40s"
                repeatCount="indefinite"
              />
            </circle>

            {/* Minimalist Overload Trajectory */}
            <path
              d="M 44 342 C 118 336, 162 302, 224 270 C 282 240, 344 226, 404 172 C 440 139, 466 108, 492 78 L 492 352 L 44 352 Z"
              fill="url(#rrOverloadFill)"
            />
            <path
              d="M 44 342 C 118 336, 162 302, 224 270 C 282 240, 344 226, 404 172 C 440 139, 466 108, 492 78"
              stroke="url(#rrIronRed)"
              strokeWidth="2.8"
              strokeLinecap="round"
              filter="url(#rrCurveGlow)"
            />
          </g>

          {/* Mid Layer: Loaded Olympic Barbell */}
          <g>
            {/* Bar Shadow */}
            <ellipse cx="275" cy="248" rx="150" ry="12" fill="#000000" opacity="0.22" />

            {/* Steel Shaft */}
            <rect x="68" y="184" width="414" height="11" rx="5.5" fill="url(#rrBarSteel)" />
            {/* Center Knurl */}
            <rect x="232" y="183" width="86" height="13" rx="2" fill="#18181B" opacity="0.72" />
            <line
              x1="242"
              y1="189.5"
              x2="308"
              y2="189.5"
              stroke="#E10600"
              strokeWidth="2"
              strokeDasharray="3 4"
            />

            {/* Left Sleeves & Calibrated Plates */}
            <rect x="94" y="178" width="14" height="23" rx="3" fill="#71717A" />
            <rect
              x="111"
              y="128"
              width="20"
              height="123"
              rx="5"
              fill="#E10600"
              stroke="#8F0400"
              strokeWidth="1.5"
            />
            <rect
              x="134"
              y="138"
              width="16"
              height="103"
              rx="4"
              fill="#2563EB"
              stroke="#1E40AF"
              strokeWidth="1.5"
            />
            <rect
              x="153"
              y="150"
              width="12"
              height="79"
              rx="3.5"
              fill="#EAB308"
              stroke="#A16207"
              strokeWidth="1.5"
            />
            <rect
              x="168"
              y="164"
              width="8"
              height="51"
              rx="2.5"
              fill="#16A34A"
              stroke="#15803D"
              strokeWidth="1.2"
            />

            {/* Right Sleeves & Calibrated Plates */}
            <rect x="442" y="178" width="14" height="23" rx="3" fill="#71717A" />
            <rect
              x="419"
              y="128"
              width="20"
              height="123"
              rx="5"
              fill="#E10600"
              stroke="#8F0400"
              strokeWidth="1.5"
            />
            <rect
              x="400"
              y="138"
              width="16"
              height="103"
              rx="4"
              fill="#2563EB"
              stroke="#1E40AF"
              strokeWidth="1.5"
            />
            <rect
              x="385"
              y="150"
              width="12"
              height="79"
              rx="3.5"
              fill="#EAB308"
              stroke="#A16207"
              strokeWidth="1.5"
            />
            <rect
              x="374"
              y="164"
              width="8"
              height="51"
              rx="2.5"
              fill="#16A34A"
              stroke="#15803D"
              strokeWidth="1.2"
            />

            {/* Specular Steel Highlights on 25kg Reds */}
            <line
              x1="117"
              y1="138"
              x2="117"
              y2="241"
              stroke="#FFFFFF"
              strokeOpacity="0.28"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="425"
              y1="138"
              x2="425"
              y2="241"
              stroke="#FFFFFF"
              strokeOpacity="0.28"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>

          {/* Front Depth Layer: Interactive PR Nodes & Minimal Telemetry */}
          <g style={frontLayerStyle}>
            <circle cx="144" cy="316" r="4.5" fill="var(--bg-app)" stroke="#E10600" strokeWidth="2.5" />
            <circle cx="224" cy="270" r="4.5" fill="var(--bg-app)" stroke="#E10600" strokeWidth="2.5" />
            <circle cx="404" cy="172" r="5" fill="var(--bg-app)" stroke="#FF5C54" strokeWidth="2.5" />

            {/* Pulsing Peak PR */}
            <circle cx="492" cy="78" r="14" fill="#E10600" opacity="0.2">
              <animate attributeName="r" values="9;18;9" dur="2.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.34;0.04;0.34" dur="2.2s" repeatCount="indefinite" />
            </circle>
            <circle cx="492" cy="78" r="6" fill="#FF4D47" stroke="#FFFFFF" strokeWidth="2" />

            {/* Crisp Minimal Callouts (No boxes/cards) */}
            <text
              x="442"
              y="56"
              fill="var(--text-primary)"
              fontSize="13"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              NEW PR · 220 KG
            </text>
            <text
              x="48"
              y="376"
              fill="var(--text-muted)"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              SET 01 · RPE 7.5
            </text>
            <text
              x="396"
              y="376"
              fill="var(--accent-ink)"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              +12.5% EST. 1RM
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};

export default HeroVectorIllustration;
