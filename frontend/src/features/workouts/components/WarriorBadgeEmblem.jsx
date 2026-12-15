import React, { useId } from 'react';

const TIER_PALETTE = {
  BRONZE: {
    rim: '#CD7F32',
    rimLight: '#F4B06E',
    coreBg: '#23140A',
    accent: '#E89B54',
    glow: 'rgba(205, 127, 50, 0.25)',
  },
  SILVER: {
    rim: '#94A3B8',
    rimLight: '#E2E8F0',
    coreBg: '#121821',
    accent: '#CBD5E1',
    glow: 'rgba(148, 163, 184, 0.25)',
  },
  GOLD: {
    rim: '#D97706',
    rimLight: '#FDE047',
    coreBg: '#231A06',
    accent: '#FACC15',
    glow: 'rgba(250, 204, 21, 0.3)',
  },
  CRIMSON: {
    rim: '#B91C1C',
    rimLight: '#FF4D4D',
    coreBg: '#240709',
    accent: '#E10600',
    glow: 'rgba(225, 6, 0, 0.35)',
  },
  MYTHIC: {
    rim: '#7C3AED',
    rimLight: '#E879F9',
    coreBg: '#1B0E2E',
    accent: '#C084FC',
    glow: 'rgba(168, 85, 247, 0.38)',
  },
};

function renderCategoryGlyph(category, color, unlocked) {
  const strokeColor = unlocked ? color : '#52525B';
  switch (category) {
    case 'INTENSITY':
      return (
        <path
          d="M27 12L17 25h7l-2 11 11-14h-7l1-10z"
          fill={unlocked ? color : 'none'}
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'VOLUME':
      return (
        <g stroke={strokeColor} strokeWidth="2" strokeLinecap="round" fill="none">
          <line x1="12" y1="24" x2="36" y2="24" />
          <rect x="14" y="17" width="3.5" height="14" rx="1" fill={unlocked ? color : 'none'} />
          <rect x="30.5" y="17" width="3.5" height="14" rx="1" fill={unlocked ? color : 'none'} />
          <rect x="10.5" y="19.5" width="2.5" height="9" rx="0.8" />
          <rect x="35" y="19.5" width="2.5" height="9" rx="0.8" />
        </g>
      );
    case 'STRENGTH':
      return (
        <path
          d="M14 31l2-13 8 6 8-6 2 13H14zm2 3.5h16"
          fill={unlocked ? color : 'none'}
          fillOpacity={unlocked ? 0.25 : 0}
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'DISCIPLINE':
    default:
      return (
        <g stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M24 12l9 4v7c0 6-4 10.5-9 13-5-2.5-9-7-9-13v-7l9-4z" fill={unlocked ? color : 'none'} fillOpacity={unlocked ? 0.22 : 0} />
          <path d="M20.5 24l2.5 2.5 5-5" />
        </g>
      );
  }
}

export function WarriorBadgeEmblem({
  tier = 'BRONZE',
  category = 'DISCIPLINE',
  unlocked = true,
  size = 52,
}) {
  const uid = useId().replace(/:/g, '');
  const palette = TIER_PALETTE[tier] || TIER_PALETTE.BRONZE;
  const gradId = `badge-grad-${uid}`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{
        width: size,
        height: size,
        filter: unlocked ? `drop-shadow(0 0 8px ${palette.glow})` : 'none',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" width={size} height={size} fill="none">
        <defs>
          <linearGradient id={gradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={unlocked ? palette.rimLight : '#3F3F46'} />
            <stop offset="55%" stopColor={unlocked ? palette.rim : '#27272A'} />
            <stop offset="100%" stopColor={unlocked ? palette.rimLight : '#18181B'} />
          </linearGradient>
        </defs>

        {/* Outer Crest */}
        {tier === 'MYTHIC' || tier === 'CRIMSON' ? (
          <path
            d="M24 3l16 7v12c0 10.2-6.8 18.6-16 22.5C14.8 40.6 8 32.2 8 22V10l16-7z"
            fill={unlocked ? palette.coreBg : '#121215'}
            stroke={`url(#${gradId})`}
            strokeWidth="2.4"
          />
        ) : tier === 'GOLD' ? (
          <polygon
            points="24,3 41,13 41,35 24,45 7,35 7,13"
            fill={unlocked ? palette.coreBg : '#121215'}
            stroke={`url(#${gradId})`}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        ) : (
          <circle
            cx="24"
            cy="24"
            r="20"
            fill={unlocked ? palette.coreBg : '#121215'}
            stroke={`url(#${gradId})`}
            strokeWidth="2.4"
          />
        )}

        {/* Inner Ring */}
        <circle
          cx="24"
          cy="24"
          r="15.5"
          stroke={unlocked ? palette.accent : '#27272A'}
          strokeOpacity={unlocked ? 0.35 : 0.7}
          strokeWidth="1"
          strokeDasharray={unlocked ? undefined : '2.5 2.5'}
        />

        {/* Category Icon Artwork */}
        {renderCategoryGlyph(category, palette.rimLight, unlocked)}

        {/* Tier Rank Stars at Bottom */}
        {unlocked && (
          <g fill={palette.rimLight}>
            {tier === 'MYTHIC' && (
              <>
                <circle cx="19" cy="40" r="1.2" />
                <circle cx="24" cy="41.5" r="1.4" />
                <circle cx="29" cy="40" r="1.2" />
              </>
            )}
            {tier === 'CRIMSON' && (
              <>
                <circle cx="21" cy="40.5" r="1.2" />
                <circle cx="27" cy="40.5" r="1.2" />
              </>
            )}
            {tier === 'GOLD' && <circle cx="24" cy="40.5" r="1.3" />}
          </g>
        )}
      </svg>
    </div>
  );
}

export default WarriorBadgeEmblem;
