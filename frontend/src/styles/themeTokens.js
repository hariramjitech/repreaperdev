export function readCssToken(name, fallback) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function getThemeMetaColor(theme) {
  return theme === 'light'
    ? readCssToken('--theme-meta-light', '#F3F3F5')
    : readCssToken('--theme-meta-dark', '#0B0B0B');
}

export function getRankBadgeColor(badgeColor) {
  return badgeColor || 'var(--rank-trainee)';
}

export const PLATE_PALETTE = [
  { weight: 25,   color: 'var(--plate-25)',   textColor: 'var(--plate-ink-light)', height: 'h-24 sm:h-28', border: 'border-red-700' },
  { weight: 20,   color: 'var(--plate-20)',   textColor: 'var(--plate-ink-light)', height: 'h-24 sm:h-28', border: 'border-blue-700' },
  { weight: 15,   color: 'var(--plate-15)',   textColor: 'var(--plate-ink-dark)',  height: 'h-20 sm:h-24', border: 'border-yellow-600' },
  { weight: 10,   color: 'var(--plate-10)',   textColor: 'var(--plate-ink-light)', height: 'h-18 sm:h-20', border: 'border-emerald-700' },
  { weight: 5,    color: 'var(--plate-5)',    textColor: 'var(--plate-ink-dark)',  height: 'h-14 sm:h-16', border: 'border-zinc-400' },
  { weight: 2.5,  color: 'var(--plate-2-5)',  textColor: 'var(--plate-ink-light)', height: 'h-11 sm:h-12', border: 'border-zinc-700' },
  { weight: 1.25, color: 'var(--plate-1-25)', textColor: 'var(--plate-ink-dark)',  height: 'h-8 sm:h-9',   border: 'border-zinc-500' },
];

export const MUSCLE_MAP_TOKENS = {
  strokeActive: 'var(--accent)',
  strokeHover: 'var(--accent-ink)',
  strokeDefault: 'var(--muscle-stroke)',
  skinStops: ['var(--muscle-skin-1)', 'var(--muscle-skin-2)', 'var(--muscle-skin-3)', 'var(--muscle-skin-4)'],
  muscleStops: ['var(--muscle-fill-1)', 'var(--muscle-fill-2)', 'var(--muscle-fill-3)'],
  hoverStops: ['var(--muscle-hover-1)', 'var(--muscle-hover-2)', 'var(--muscle-hover-3)'],
  activeStops: ['var(--muscle-active-1)', 'var(--muscle-active-2)', 'var(--muscle-active-3)'],
  tendonColor: 'var(--muscle-tendon)',
  shadowColor: 'var(--muscle-shadow)',
  glowColor: 'var(--muscle-glow)',
  frameStroke: 'var(--muscle-frame-stroke)',
  jointStroke: 'var(--muscle-joint-stroke)',
  neckStroke: 'var(--muscle-neck-stroke)',
  ankleStroke: 'var(--muscle-ankle-stroke)',
  kneeStroke: 'var(--muscle-knee-stroke)',
};

export function getClerkPalette(isLight = false) {
  return {
    bg: isLight ? '#FFFFFF' : readCssToken('--bg-surface', '#141416'),
    inputBg: isLight ? '#FFFFFF' : readCssToken('--bg-input', '#101012'),
    surface2: isLight ? '#ECECF0' : readCssToken('--bg-surface-2', '#1F1F1F'),
    border: isLight ? '#C6C6D0' : readCssToken('--border-strong', '#383840'),
    ink: isLight ? '#0B0B0B' : readCssToken('--text-primary', '#FFFFFF'),
    ink2: isLight ? '#46464F' : readCssToken('--text-secondary', '#B4B4BE'),
    accent: readCssToken('--accent', '#E10600'),
    accentHover: readCssToken('--accent-hover', '#C20500'),
    textOnAccent: '#FFFFFF',
    alertBg: isLight ? '#FEF2F2' : 'rgba(225, 6, 0, 0.10)',
    alertBorder: isLight ? '#FECACA' : 'rgba(225, 6, 0, 0.28)',
  };
}
