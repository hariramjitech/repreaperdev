/**
 * RepReaper Safe Formatting Utilities
 * Prevents "Cannot read properties of undefined (reading 'toLocaleString')" crashes
 * and handles edge cases (null, undefined, NaN, invalid dates) gracefully.
 */

export const formatNumber = (value, fallback = '0') => {
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
    return fallback;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return num.toLocaleString();
};

export const formatKg = (value, fallback = '0') => {
  return `${formatNumber(value, fallback)} kg`;
};

export const formatXp = (value, fallback = '0') => {
  return `${formatNumber(value, fallback)} XP`;
};

export const formatBlood = (value, fallback = '0') => {
  return `${formatNumber(value, fallback)} BLOOD`;
};

export const formatDate = (dateValue, options = {}, fallback = 'Recently') => {
  if (!dateValue) return fallback;
  try {
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return fallback;
    return d.toLocaleDateString(undefined, options);
  } catch {
    return fallback;
  }
};

export const formatRelativeTime = (dateValue, fallback = 'Just now') => {
  if (!dateValue) return fallback;
  try {
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return fallback;
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return d.toLocaleDateString();
  } catch {
    return fallback;
  }
};
