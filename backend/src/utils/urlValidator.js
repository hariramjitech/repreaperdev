const { z } = require('zod');

function isSafeHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function safeHttpUrl(message = 'Must be a valid http(s) URL') {
  return z
    .string()
    .trim()
    .url(message)
    .refine(isSafeHttpUrl, 'URL must use http or https protocol');
}

module.exports = {
  isSafeHttpUrl,
  safeHttpUrl,
};
