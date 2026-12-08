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
  } catch (error) {
    logger.fatal({ err: error.message }, 'Failed to start RepReaper server');
    process.exit(1);
  }
}

const handleShutdown = async (signal) => {
  logger.info({ signal }, 'Initiating graceful shutdown');
  const finish = async () => {
    await closeWorkoutQueue();
    await closeRedis();
    await disconnectDatabase();
    process.exit(0);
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
