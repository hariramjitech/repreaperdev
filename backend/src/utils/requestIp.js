function normalizeIp(rawIp) {
  if (!rawIp || typeof rawIp !== 'string') return null;
  const trimmed = rawIp.trim();
  if (!trimmed) return null;
  return trimmed.startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
}

function getClientIp(req) {
  if (!req) return null;
  const forwardedFor =
    typeof req.get === 'function' ? req.get('x-forwarded-for') : req.headers?.['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim().length > 0) {
    const firstHop = forwardedFor.split(',')[0];
    const normalized = normalizeIp(firstHop);
    if (normalized) return normalized;
  }
  return normalizeIp(req.ip || req.socket?.remoteAddress || null);
}

module.exports = {
  getClientIp,
};
