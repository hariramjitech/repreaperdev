const config = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const { getRedisClient, closeRedis } = require('./config/redis');
const { startWorkoutWorker, closeWorkoutQueue } = require('./queues/workoutQueue');
const { logger } = require('./config/logger');

let isShuttingDown = false;

async function bootstrapWorker() {
  try {
    config.assertProductionEnv();

    if (!config.REDIS_URL || config.NODE_ENV === 'test' || process.env.VERCEL === '1') {
      logger.warn('Workout worker skipped (missing REDIS_URL or disabled in current environment)');
      process.exit(0);
    }

    await connectDatabase();
    getRedisClient();

    const worker = startWorkoutWorker();
    if (!worker) {
      logger.warn('Workout worker did not start; closing connections and exiting');
      await closeRedis();
      await disconnectDatabase();
      process.exit(1);
    }

    logger.info({ env: config.NODE_ENV }, 'RepReaper standalone BullMQ worker started');
  } catch (error) {
    logger.fatal({ err: error.message }, 'Failed to start RepReaper worker');
    await closeRedis().catch(() => {});
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

async function handleShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, 'Shutting down standalone worker');

  const forceExitTimer = setTimeout(() => {
    logger.error({ signal }, 'Worker shutdown timed out; forcing exit');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    await closeWorkoutQueue();
    await closeRedis();
    await disconnectDatabase();
    clearTimeout(forceExitTimer);
    process.exit(0);
  } catch (error) {
    logger.error({ err: error.message }, 'Error during worker shutdown');
    process.exit(1);
  }
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Worker Unhandled Rejection');
});

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Worker Uncaught Exception');
  process.exit(1);
});

bootstrapWorker();
