const config = require('../config/env');
const { getRedisClient, isRedisReady } = require('../config/redis');

const MAX_LOCAL_CACHE_ENTRIES = 500;
const localCache = new Map();

function pruneLocalCache() {
  const now = Date.now();
  for (const [key, entry] of localCache.entries()) {
    if (entry.expiresAt <= now) {
      localCache.delete(key);
    }
  }
  while (localCache.size >= MAX_LOCAL_CACHE_ENTRIES) {
    const oldestKey = localCache.keys().next().value;
    if (!oldestKey) break;
    localCache.delete(oldestKey);
  }
}

async function getJson(key) {
  if (config.NODE_ENV === 'test') return null;

  const client = getRedisClient();
  if (client && isRedisReady()) {
    try {
      const raw = await client.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      // Fall through to local fallback
    }
  }

  const entry = localCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    localCache.delete(key);
    return null;
  }
  return entry.value;
}

async function setJson(key, value, ttlSeconds = 60) {
  if (!key || value === undefined || config.NODE_ENV === 'test' || ttlSeconds <= 0) return;

  const client = getRedisClient();
  if (client && isRedisReady()) {
    try {
      await client.set(key, JSON.stringify(value), 'EX', Math.ceil(ttlSeconds));
      return;
    } catch {
      // Fall through to local fallback
    }
  }

  localCache.delete(key);
  pruneLocalCache();
  localCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

async function delByPrefix(prefix) {
  if (!prefix || typeof prefix !== 'string') return;

  for (const key of localCache.keys()) {
    if (key.startsWith(prefix)) {
      localCache.delete(key);
    }
  }

  const client = getRedisClient();
  if (client && isRedisReady()) {
    try {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await client.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) {
          await client.del(...keys);
        }
      } while (cursor !== '0');
    } catch {
      // Ignore cache invalidation error so mutations still succeed
    }
  }
}

function clearLocalCache() {
  localCache.clear();
}

module.exports = {
  getJson,
  setJson,
  delByPrefix,
  clearLocalCache,
};
