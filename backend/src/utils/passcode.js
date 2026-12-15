const crypto = require('crypto');
const util = require('util');

const scryptAsync = util.promisify(crypto.scrypt);
const PREFIX = 'scrypt$';

/**
 * Hashes a plain-text passcode using Node's built-in async scrypt with a random 16-byte salt.
 */
async function hashPasscode(plain) {
  if (!plain) return null;
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(String(plain), salt, 32);
  return `${PREFIX}${salt}$${derived.toString('hex')}`;
}

/**
 * Verifies a plain-text passcode against a stored hash (with timing-safe legacy plain-text fallback).
 */
async function verifyPasscode(plain, stored) {
  if (!plain || !stored) return false;
  const plainStr = String(plain);
  const storedStr = String(stored);

  if (!storedStr.startsWith(PREFIX)) {
    // TODO: Remove legacy plaintext fallback after running migratePasscodes.js in production
    // and confirming zero non-"scrypt$" competition or team passcodes remain in MongoDB.
    const plainDigest = crypto.createHash('sha256').update(plainStr).digest();
    const storedDigest = crypto.createHash('sha256').update(storedStr).digest();
    return crypto.timingSafeEqual(plainDigest, storedDigest);
  }

  const parts = storedStr.slice(PREFIX.length).split('$');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || expectedHex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(expectedHex)) {
    return false;
  }

  const derivedBuf = await scryptAsync(plainStr, salt, 32);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

module.exports = { hashPasscode, verifyPasscode };
