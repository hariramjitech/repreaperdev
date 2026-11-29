export function readCssToken(name, fallback) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function getThemeMetaColor(theme) {
  return theme === 'light'
    ? readCssToken('--theme-meta-light', 'rgb(247, 247, 248)')
    : readCssToken('--theme-meta-dark', 'rgb(11, 11, 11)');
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
  strokeDefault: 'var(--muscle-stroke)',
  skinStops: ['var(--muscle-skin-1)', 'var(--muscle-skin-2)', 'var(--muscle-skin-3)', 'var(--muscle-skin-4)'],
  muscleStops: ['var(--muscle-fill-1)', 'var(--muscle-fill-2)', 'var(--muscle-fill-3)'],
  activeStops: ['var(--muscle-active-1)', 'var(--muscle-active-2)', 'var(--muscle-active-3)'],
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
    bg: isLight ? 'rgb(255, 255, 255)' : readCssToken('--bg-surface', 'rgb(20, 20, 22)'),
    inputBg: isLight ? 'rgb(255, 255, 255)' : readCssToken('--bg-input', 'rgb(15, 15, 18)'),
    surface2: isLight ? 'rgb(241, 242, 244)' : readCssToken('--bg-surface-2', 'rgb(31, 31, 31)'),
    border: isLight ? 'rgb(212, 212, 216)' : readCssToken('--border-strong', 'rgb(56, 56, 62)'),
    ink: isLight ? 'rgb(17, 24, 39)' : readCssToken('--text-primary', 'rgb(255, 255, 255)'),
    ink2: isLight ? 'rgb(75, 85, 99)' : readCssToken('--text-secondary', 'rgb(161, 161, 170)'),
    accent: readCssToken('--accent', 'rgb(225, 6, 0)'),
    accentHover: readCssToken('--accent-hover', 'rgb(184, 5, 0)'),
    textOnAccent: 'rgb(255, 255, 255)',
    alertBg: isLight ? 'rgb(254, 242, 242)' : 'rgba(220,38,38,0.12)',
    alertBorder: isLight ? 'rgb(254, 202, 202)' : 'rgba(220,38,38,0.35)',
  };
}
