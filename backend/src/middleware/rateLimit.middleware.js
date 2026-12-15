const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const config = require('../config/env');
const { getRedisClient, isRedisReady } = require('../config/redis');

function createRedisRateLimitStore(prefix, windowMs) {
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const localBuckets = new Map();
  const MAX_LOCAL_KEYS = 10000;

  function incrementLocal(key) {
    const now = Date.now();
    let entry = localBuckets.get(key);
    if (!entry || entry.resetAt <= now) {
      if (localBuckets.size >= MAX_LOCAL_KEYS) {
        for (const [k, v] of localBuckets) {
          if (v.resetAt <= now || localBuckets.size >= MAX_LOCAL_KEYS) {
            localBuckets.delete(k);
          }
          if (localBuckets.size < MAX_LOCAL_KEYS) break;
        }
      }
      entry = { hits: 0, resetAt: now + windowMs };
      localBuckets.set(key, entry);
    }
    entry.hits += 1;
    return { totalHits: entry.hits, resetTime: new Date(entry.resetAt) };
  }

  return {
    async increment(key) {
      const client = getRedisClient();
      if (!client || !isRedisReady()) {
        return incrementLocal(key);
      }
      try {
        const namespacedKey = `rl:${prefix}:${key}`;
        let hits;
        let ttl;
        if (typeof client.eval === 'function') {
          const lua = `
            local c = redis.call('INCR', KEYS[1])
            local t = redis.call('TTL', KEYS[1])
            if c == 1 or t == -1 then
              redis.call('EXPIRE', KEYS[1], ARGV[1])
              t = tonumber(ARGV[1])
            end
            return {c, t}
          `;
          const res = await client.eval(lua, 1, namespacedKey, windowSeconds);
          hits = Number(res?.[0]) || 1;
          ttl = Number(res?.[1]) || windowSeconds;
        } else {
          hits = await client.incr(namespacedKey);
          ttl = await client.ttl(namespacedKey);
          if (hits === 1 || ttl === -1) {
            await client.expire(namespacedKey, windowSeconds);
            ttl = windowSeconds;
          }
        }
        const resetTime = new Date(Date.now() + Math.max(1, ttl) * 1000);
        return { totalHits: hits, resetTime };
      } catch {
        return incrementLocal(key);
      }
    },
    async decrement(key) {
      const entry = localBuckets.get(key);
      if (entry && entry.hits > 0) {
        entry.hits -= 1;
      }
      const client = getRedisClient();
      if (client && isRedisReady()) {
        await client.decr(`rl:${prefix}:${key}`).catch(() => {});
      }
    },
    async resetKey(key) {
      localBuckets.delete(key);
      const client = getRedisClient();
      if (client && isRedisReady()) {
        await client.del(`rl:${prefix}:${key}`).catch(() => {});
      }
    },
  };
}

function buildLimiter({ prefix, windowMs = 60 * 1000, max, message, keyGenerator, skip }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: skip || (() => config.NODE_ENV === 'test'),
    keyGenerator,
    validate: { forwardedHeader: false, xForwardedForHeader: false },
    store: config.REDIS_URL ? createRedisRateLimitStore(prefix, windowMs) : undefined,
    passOnStoreError: true,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: message || 'Too many requests. Please slow down and try again shortly.',
        },
        meta: {
          requestId: req.requestId || null,
          timestamp: new Date().toISOString(),
        },
      });
    },
  });
}

const authLimiter = buildLimiter({
  prefix: 'auth',
  windowMs: 60 * 1000,
  max: config.RATE_LIMIT_AUTH_MAX,
  message: 'Too many authentication requests. Please wait a minute and try again.',
});

const workoutSyncLimiter = buildLimiter({
  prefix: 'workout',
  windowMs: 60 * 1000,
  max: config.RATE_LIMIT_WORKOUT_MAX,
  keyGenerator: (req) => (req.userId ? String(req.userId) : ipKeyGenerator(req.ip || '127.0.0.1')),
  message: 'Workout sync rate limit exceeded. Please wait briefly before retrying.',
});

const publicSearchLimiter = buildLimiter({
  prefix: 'public',
  windowMs: 60 * 1000,
  max: config.RATE_LIMIT_PUBLIC_MAX,
  message: 'Catalog search rate limit exceeded. Please pause before searching again.',
});

function createCompetitionJoinLimiter(options = {}) {
  return buildLimiter({
    prefix: 'comp-join',
    windowMs: 10 * 60 * 1000,
    max: 5,
    keyGenerator: (req) => {
      const userKey = req.user?._id || req.userId || ipKeyGenerator(req.ip || '127.0.0.1');
      const competitionKey = req.params?.id || 'unknown';
      return `${String(userKey)}:${String(competitionKey)}`;
    },
    message: 'Too many join attempts for this competition. Please wait 10 minutes and try again.',
    ...options,
  });
}

const competitionJoinLimiter = createCompetitionJoinLimiter();

const apiLimiter = buildLimiter({
  prefix: 'api',
  windowMs: 60 * 1000,
  max: config.RATE_LIMIT_GLOBAL_MAX,
});

module.exports = {
  authLimiter,
  workoutSyncLimiter,
  publicSearchLimiter,
  competitionJoinLimiter,
  createCompetitionJoinLimiter,
  apiLimiter,
  createRedisRateLimitStore,
};
