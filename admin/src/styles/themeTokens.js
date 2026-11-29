function readCssToken(name, fallback) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function getAdminClerkAppearance() {
  return {
    variables: {
      colorPrimary: readCssToken('--color-reaper-red', 'rgb(225, 6, 0)'),
      colorBackground: readCssToken('--color-obsidian-auth', 'rgb(17, 20, 26)'),
      colorText: readCssToken('--color-ink-light', 'rgb(244, 244, 245)'),
      colorInputBackground: readCssToken('--color-obsidian', 'rgb(8, 9, 10)'),
      colorInputText: readCssToken('--color-ink-light', 'rgb(244, 244, 245)'),
      borderRadius: '0.75rem',
    },
  };
}
