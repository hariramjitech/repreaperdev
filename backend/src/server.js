const app = require('./app');
const config = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const { closeRedis, getRedisClient } = require('./config/redis');
const { closeWorkoutQueue } = require('./queues/workoutQueue');
const { logger } = require('./config/logger');

let server;

async function bootstrap() {
  try {
    config.assertProductionEnv();
    await connectDatabase();
    getRedisClient();

    server = app.listen(config.PORT, '0.0.0.0', () => {
      logger.info(
        {
          port: config.PORT,
          env: config.NODE_ENV,
          apiPrefix: config.API_PREFIX,
        },
        'RepReaper core API started'
      );
    });

    // Align timeouts with reverse proxies/load balancers to avoid premature 502s.
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
    server.requestTimeout = 30000;
  } catch (error) {
    logger.fatal({ err: error.message }, 'Failed to start RepReaper server');
    process.exit(1);
  }
}

let isShuttingDown = false;

const handleShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, 'Initiating graceful shutdown');

  const forceExitTimer = setTimeout(() => {
    logger.error({ signal }, 'Graceful shutdown timed out; forcing exit');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  const finish = async () => {
    try {
      await closeWorkoutQueue();
      await closeRedis();
      await disconnectDatabase();
      clearTimeout(forceExitTimer);
      process.exit(0);
    } catch (error) {
      logger.error({ err: error.message }, 'Error during graceful shutdown');
      process.exit(1);
    }
  };

  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
      finish();
    });
  } else {
    await finish();
  }
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled Rejection');
});

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught Exception');
  process.exit(1);
});

bootstrap();
