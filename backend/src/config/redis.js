const Redis = require('ioredis');
const config = require('./env');
const { logger } = require('./logger');

let redisClient = null;
let redisReady = false;

function getRedisClient() {
  if (!config.REDIS_URL || config.NODE_ENV === 'test') {
    return null;
  }
  if (redisClient) {
    return redisClient;
  }

  redisClient = new Redis(config.REDIS_URL, {
    lazyConnect: true,
    connectTimeout: 2000,
    commandTimeout: 1500,
    maxRetriesPerRequest: null,
    enableOfflineQueue: false,
    retryStrategy(times) {
      if (times > 5) return null;
      return Math.min(times * 250, 2000);
    },
  });

  redisClient.on('ready', () => {
    redisReady = true;
    logger.info('[Redis] Connection ready');
  });

  redisClient.on('error', (err) => {
    redisReady = false;
    logger.warn({ err: err.message }, '[Redis] Connection warning; falling back safely');
  });

  redisClient.on('close', () => {
    redisReady = false;
  });

  redisClient.connect().catch((err) => {
    redisReady = false;
    logger.warn({ err: err.message }, '[Redis] Initial connect failed; using in-memory fallback');
  });

  return redisClient;
}

function isRedisReady() {
  return Boolean(redisClient && redisReady && redisClient.status === 'ready');
}

async function closeRedis() {
  if (!redisClient) return;
  try {
    await redisClient.quit();
  } catch {
    redisClient.disconnect();
  } finally {
    redisClient = null;
    redisReady = false;
  }
}

module.exports = {
  getRedisClient,
  isRedisReady,
  closeRedis,
};
