/**
 * Parse a query pagination integer safely.
 * Returns `defaultValue` for blank/non-finite inputs and clamps numbers <= 0 to 1.
 */
function parsePositiveInt(value, defaultValue = 1) {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    return defaultValue;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return defaultValue;
  }
  return Math.max(1, Math.floor(parsed));
}

/**
 * Compute consistent bounded pagination values (`page`, `limit`, `skip`).
 */
function parsePagination(query = {}, { defaultLimit = 50, maxLimit = 100 } = {}) {
  const page = parsePositiveInt(query?.page, 1);
  const limit = Math.min(maxLimit, parsePositiveInt(query?.limit, defaultLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

module.exports = {
  parsePositiveInt,
  parsePagination,
};
