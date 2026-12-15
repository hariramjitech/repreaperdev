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
