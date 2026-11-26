const crypto = require('crypto');

const PREFIX = 'scrypt$';

/**
 * Hashes a plain-text passcode using Node's built-in scrypt with a random 16-byte salt.
 */
function hashPasscode(plain) {
  if (!plain) return null;
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 32).toString('hex');
  return `${PREFIX}${salt}$${derived}`;
}

/**
 * Verifies a plain-text passcode against a stored hash (with legacy plain-text fallback).
 */
function verifyPasscode(plain, stored) {
  if (!plain || !stored) return false;
  if (!stored.startsWith(PREFIX)) {
    return String(plain) === String(stored);
  }
  const parts = stored.slice(PREFIX.length).split('$');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derivedBuf = crypto.scryptSync(String(plain), salt, 32);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

module.exports = { hashPasscode, verifyPasscode };
