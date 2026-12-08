const app = require('../src/app');
const config = require('../src/config/env');
const { connectDatabase } = require('../src/config/database');
const { getRedisClient } = require('../src/config/redis');
const { logger } = require('../src/config/logger');

let hasLoggedProdEnvWarning = false;

module.exports = async function handler(req, res) {
  if (!hasLoggedProdEnvWarning) {
    try {
      config.assertProductionEnv();
    } catch (err) {
      hasLoggedProdEnvWarning = true;
      logger.error({ err: err?.message }, '[Serverless] Production environment validation failed');
    }
  }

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
