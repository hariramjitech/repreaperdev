const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const { getRedisClient } = require('../src/config/redis');
const { logger } = require('../src/config/logger');

module.exports = async function handler(req, res) {
  try {
    await connectDatabase();
  } catch (err) {
    req.dbUnavailable = true;
    logger.error({ err: err?.message }, '[Serverless] Database connection failed for request');
  }

  try {
    getRedisClient();
  } catch (err) {
    logger.warn({ err: err?.message }, '[Serverless] Redis client initialization warning');
  }

  return app(req, res);
};
