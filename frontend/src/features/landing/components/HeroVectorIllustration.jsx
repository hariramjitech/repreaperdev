import React, { useRef, useState } from 'react';

const PLATES = [
  {
    id: '25',
    weight: '25 KG',
    label: 'REAPER RED',
    rim: '#E10600',
    rimDark: '#8F0400',
    rimLight: '#FF5C54',
    glow: 'rgba(225, 6, 0, 0.28)',
  },
  {
    id: '20',
    weight: '20 KG',
    label: 'IRON BLUE',
    rim: '#2563EB',
    rimDark: '#1E3A8A',
    rimLight: '#60A5FA',
    glow: 'rgba(37, 99, 235, 0.26)',
  },
  {
    id: '15',
    weight: '15 KG',
    label: 'GLADIATOR GOLD',
    rim: '#EAB308',
    rimDark: '#854D0E',
    rimLight: '#FDE047',
    glow: 'rgba(234, 179, 8, 0.24)',
  },
  {
    id: '50',
    weight: '50 KG',
    label: 'PARAGON OBSIDIAN',
    rim: '#27272A',
    rimDark: '#09090B',
    rimLight: '#E10600',
    glow: 'rgba(225, 6, 0, 0.34)',
  },
];

const BOLT_ANGLES = [0, 60, 120, 180, 240, 300];

/**
 * Seamless, mouse-interactive calibrated competition plate + RepReaper emblem.
 * Tilts in 3D with cursor movement, rotates its machined hub, and cycles plate weights on click.
 */
export const HeroVectorIllustration = () => {
  const containerRef = useRef(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false });
  const [plateIdx, setPlateIdx] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  const plate = PLATES[plateIdx];

  const handleMouseMove = (e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointer({ x: nx, y: ny, active: true });
  };

  const handleMouseLeave = () => {
    setPointer({ x: 0, y: 0, active: false });
  };

  const handleCyclePlate = () => {
    setPlateIdx((prev) => (prev + 1) % PLATES.length);
    setPulseKey((k) => k + 1);
  };

  const tiltStyle = {
    transform: `perspective(950px) rotateY(${pointer.x * 11}deg) rotateX(${-pointer.y * 10}deg) scale(${pointer.active ? 1.025 : 1})`,
    transition: pointer.active
      ? 'transform 110ms cubic-bezier(0.2, 0.8, 0.2, 1)'
      : 'transform 520ms cubic-bezier(0.2, 0.8, 0.2, 1)',
  };

  const hubSpinDeg = pointer.active ? pointer.x * 18 + pointer.y * 10 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleCyclePlate}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCyclePlate();
        }
      }}
      aria-label={`Interactive ${plate.weight} competition plate. Click to cycle plate weight.`}
      className="relative w-full max-w-[460px] mx-auto select-none cursor-pointer group focus:outline-none"
    >
      {/* Seamless cursor-reactive aura */}
      <div
        className="pointer-events-none absolute inset-2 rounded-full blur-3xl transition-all duration-500"
        style={{
          transform: `translate3d(${pointer.x * 26}px, ${pointer.y * 22}px, 0)`,
          background: `radial-gradient(circle, ${plate.glow} 0%, transparent 70%)`,
        }}
        aria-hidden="true"
      />

      <div style={tiltStyle} className="relative">
        <svg
          viewBox="0 0 440 440"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block overflow-visible"
        >
          <defs>
            <radialGradient id="rrPlateBody" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor={plate.rimLight} stopOpacity="0.95" />
              <stop offset="48%" stopColor={plate.rim} />
              <stop offset="100%" stopColor={plate.rimDark} />
            </radialGradient>

            <radialGradient id="rrSteelHub" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#F4F4F5" />
              <stop offset="45%" stopColor="#A1A1AA" />
              <stop offset="85%" stopColor="#52525B" />
              <stop offset="100%" stopColor="#27272A" />
            </radialGradient>

            <radialGradient id="rrBarHole" cx="50%" cy="50%" r="50%">
              <stop offset="60%" stopColor="#09090B" />
              <stop offset="100%" stopColor="#27272A" />
            </radialGradient>

            <path
              id="rrTopArc"
              d="M 88 220 A 132 132 0 0 1 352 220"
              fill="none"
            />
            <path
              id="rrBottomArc"
              d="M 352 220 A 132 132 0 0 1 88 220"
              fill="none"
            />
          </defs>

          {/* Outer Kinetic Shockwave Rings (expand on click) */}
          <circle
            key={`wave-${pulseKey}`}
            cx="220"
            cy="220"
            r="176"
            stroke={plate.rimLight}
            strokeWidth="2"
            opacity="0"
          >
            <animate
              attributeName="r"
              from="176"
              to="216"
              dur="0.7s"
              begin="0s"
              fill="freeze"
            />
            <animate
              attributeName="opacity"
              from="0.65"
              to="0"
              dur="0.7s"
              begin="0s"
              fill="freeze"
            />
          </circle>

          {/* Ambient Outer Orbit Ticks */}
          <circle
            cx="220"
            cy="220"
            r="202"
            stroke="var(--border-strong)"
            strokeWidth="1"
            strokeDasharray="2 10"
            opacity="0.7"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 220 220"
              to="360 220 220"
              dur="45s"
              repeatCount="indefinite"
            />
          </circle>

          {/* Drop Shadow */}
          <ellipse cx="220" cy="404" rx="126" ry="12" fill="#000000" opacity="0.28" />

          {/* Main Competition Plate Body */}
          <circle
            cx="220"
            cy="220"
            r="174"
            fill="url(#rrPlateBody)"
            stroke={plate.rimDark}
            strokeWidth="4"
          />

          {/* Machined Outer Lip & Grip Groove */}
          <circle
            cx="220"
            cy="220"
            r="164"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
          <circle
            cx="220"
            cy="220"
            r="150"
            stroke="#000000"
            strokeOpacity="0.35"
            strokeWidth="6"
          />
          <circle
            cx="220"
            cy="220"
            r="146"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="1"
          />

          {/* Curved Embossed Plate Typography */}
          <text
            fill="#FFFFFF"
            fillOpacity="0.92"
            fontSize="16"
            fontWeight="800"
            fontFamily="Orbitron, Inter, sans-serif"
            letterSpacing="4"
          >
            <textPath href="#rrTopArc" startOffset="50%" textAnchor="middle">
              REPREAPER · {plate.weight}
            </textPath>
          </text>

          <text
            fill="#FFFFFF"
            fillOpacity="0.72"
            fontSize="11"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="3"
          >
            <textPath href="#rrBottomArc" startOffset="50%" textAnchor="middle">
              CALIBRATED · {plate.label}
            </textPath>
          </text>

          {/* Rotating Machined Steel Center Hub (follows mouse) */}
          <g
            style={{
              transform: `rotate(${hubSpinDeg}deg)`,
              transformOrigin: '220px 220px',
              transition: pointer.active ? 'transform 140ms ease-out' : 'transform 500ms ease-out',
            }}
          >
            <circle
              cx="220"
              cy="220"
              r="94"
              fill="url(#rrSteelHub)"
              stroke="#18181B"
              strokeWidth="3"
            />
            <circle
              cx="220"
              cy="220"
              r="84"
              stroke="#FFFFFF"
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="18 8"
            />

            {/* 6 Steel Hex Bolts */}
            {BOLT_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const bx = 220 + Math.cos(rad) * 68;
              const by = 220 + Math.sin(rad) * 68;
              return (
                <g key={deg}>
                  <circle cx={bx} cy={by} r="7.5" fill="#18181B" />
                  <circle cx={bx} cy={by} r="5.5" fill="#D4D4D8" />
                  <circle cx={bx} cy={by} r="2.2" fill="#3F3F46" />
                </g>
              );
            })}

            {/* Center 50mm Olympic Sleeve Bore */}
            <circle
              cx="220"
              cy="220"
              r="40"
              fill="url(#rrBarHole)"
              stroke="#52525B"
              strokeWidth="3"
            />
            <circle
              cx="220"
              cy="220"
              r="34"
              stroke={plate.rimLight}
              strokeWidth="1.5"
              strokeOpacity="0.55"
            />

            {/* Reaper Scythe / Blade Crest inside Hub */}
            <path
              d="M 205 234 L 224 202 C 231 196, 241 197, 244 203 C 236 204, 230 209, 226 216 L 214 236 Z"
              fill={plate.rimLight}
            />
          </g>
        </svg>

        {/* Subtle interactive hint */}
        <p className="mt-1 text-center text-[11px] font-mono tracking-wider text-muted group-hover:text-ink-2 transition-colors">
          MOVE CURSOR · CLICK PLATE TO LOAD ({plate.weight})
        </p>
      </div>
    </div>
  );
};

export default HeroVectorIllustration;
