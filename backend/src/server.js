const app = require('./app');
const config = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');

let server;

async function bootstrap() {
  try {
    // 1. Initialize MongoDB connection
    await connectDatabase();

    // 1b. Auto-seed core exercise catalogue if empty
    try {
      const { ensureExercisesSeeded } = require('./services/exercise.service');
      await ensureExercisesSeeded();
    } catch (seedErr) {
      console.warn('⚠️ [Server] Exercise auto-seed note:', seedErr.message);
    }

    // 2. Start HTTP server
    server = app.listen(config.PORT, '0.0.0.0', () => {
      console.log('====================================================');
      console.log(`💀 REPREAPER CORE API ENGINE STARTED`);
      console.log(`📡 Port:        ${config.PORT}`);
      console.log(`🌍 Environment: ${config.NODE_ENV}`);
      console.log(`🔗 API Base:    http://localhost:${config.PORT}${config.API_PREFIX}`);
      console.log('====================================================');
    });
  } catch (error) {
    console.error('❌ Failed to start RepReaper server:', error.message);
    process.exit(1);
  }
}

// Graceful Shutdown Handling
const handleShutdown = async (signal) => {
  console.log(`\n🛑 Received ${signal}. Initiating graceful shutdown...`);
  if (server) {
    server.close(async () => {
      console.log('🔒 HTTP server closed.');
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception thrown:', error);
  process.exit(1);
});

bootstrap();
