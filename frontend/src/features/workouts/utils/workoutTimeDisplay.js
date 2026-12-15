export function formatClockTime(value) {
  if (value === null || value === undefined || value === '') return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatTimerDuration(secs) {
  const safeSecs = Math.max(0, Math.floor(Number(secs) || 0));
  const hours = Math.floor(safeSecs / 3600);
  const mins = Math.floor((safeSecs % 3600) / 60);
  const remainder = safeSecs % 60;
  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
}

export function formatHumanDuration(secs) {
  const safeSecs = Math.max(0, Math.floor(Number(secs) || 0));
  const hours = Math.floor(safeSecs / 3600);
  const mins = Math.floor((safeSecs % 3600) / 60);
  const remainder = safeSecs % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  if (mins > 0) {
    return remainder > 0 ? `${mins}m ${remainder}s` : `${mins}m`;
  }
  return `${remainder}s`;
}

export function computeLivePausedSeconds(timing, nowMs = Date.now()) {
  const base = Math.max(0, Math.floor(Number(timing?.totalPausedSeconds) || 0));
  if (!timing?.isPaused || !timing?.pausedAt) return base;
  const pausedAtMs = new Date(timing.pausedAt).getTime();
  if (!Number.isFinite(pausedAtMs)) return base;
  return base + Math.max(0, Math.floor((nowMs - pausedAtMs) / 1000));
}

export function formatTimeRange(startVal, endVal, { startLocal, endLocal } = {}) {
  const startText = startLocal || formatClockTime(startVal);
  const endText = endLocal || formatClockTime(endVal);
  if (startText && endText) return `${startText} – ${endText}`;
  return startText || endText || '';
}
