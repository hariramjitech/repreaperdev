/**
 * RepReaper Safe Formatting Utilities
 * Prevents "Cannot read properties of undefined (reading 'toLocaleString')" crashes
 * and handles edge cases (null, undefined, NaN, invalid dates) gracefully.
 */

export const LBS_PER_KG = 2.20462;

export const isImperialUnits = (preferredUnits) =>
  String(preferredUnits || '').toUpperCase() === 'IMPERIAL_LBS';

export const kgToLbs = (kg, decimals = 1) => {
  const num = Number(kg);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const factor = 10 ** decimals;
  return Math.round(num * LBS_PER_KG * factor) / factor;
};

export const lbsToKg = (lbs, decimals = 2) => {
  const num = Number(lbs);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const factor = 10 ** decimals;
  return Math.round((num / LBS_PER_KG) * factor) / factor;
};

export const getWeightUnitLabel = (preferredUnits) =>
  isImperialUnits(preferredUnits) ? 'lbs' : 'kg';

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

export const formatWeight = (weightKg, preferredUnits = 'METRIC_KG', fallback = '0') => {
  if (weightKg === null || weightKg === undefined || (typeof weightKg === 'string' && !weightKg.trim())) {
    return `${fallback} ${getWeightUnitLabel(preferredUnits)}`;
  }
  const num = Number(weightKg);
  if (!Number.isFinite(num)) return `${fallback} ${getWeightUnitLabel(preferredUnits)}`;
  if (isImperialUnits(preferredUnits)) {
    return `${formatNumber(kgToLbs(num, 1), fallback)} lbs`;
  }
  const rounded = Math.round(num * 100) / 100;
  return `${formatNumber(rounded, fallback)} kg`;
};

export const formatVolume = (volumeKg, preferredUnits = 'METRIC_KG', fallback = '0') => {
  if (volumeKg === null || volumeKg === undefined || (typeof volumeKg === 'string' && !volumeKg.trim())) {
    return `${fallback} ${getWeightUnitLabel(preferredUnits)}`;
  }
  const num = Number(volumeKg);
  if (!Number.isFinite(num)) return `${fallback} ${getWeightUnitLabel(preferredUnits)}`;
  if (isImperialUnits(preferredUnits)) {
    return `${formatNumber(Math.round(num * LBS_PER_KG), fallback)} lbs`;
  }
  return `${formatNumber(Math.round(num), fallback)} kg`;
};

export const formatDuration = (seconds, fallback = '0m') => {
  const num = Number(seconds);
  if (!Number.isFinite(num) || num < 0) return fallback;
  const whole = Math.floor(num);
  if (whole === 0) return '0m';
  if (whole < 60) return `${whole}s`;
  const hours = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  const secs = whole % 60;
  return whole < 600 && secs >= 15 ? `${mins}m ${secs}s` : `${mins}m`;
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
