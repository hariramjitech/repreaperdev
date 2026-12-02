function readCssToken(name, fallback) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function getAdminClerkAppearance() {
  return {
    variables: {
      colorPrimary: readCssToken('--color-reaper-red', 'rgb(225, 6, 0)'),
      colorBackground: readCssToken('--color-obsidian-auth', 'rgb(16, 16, 18)'),
      colorText: readCssToken('--color-ink-light', 'rgb(255, 255, 255)'),
      colorInputBackground: readCssToken('--color-obsidian', 'rgb(11, 11, 11)'),
      colorInputText: readCssToken('--color-ink-light', 'rgb(255, 255, 255)'),
      borderRadius: '0.75rem',
    },
  };
}
