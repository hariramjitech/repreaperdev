const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const { requestContextMiddleware } = require('./config/logger');
const { apiLimiter } = require('./middleware/rateLimit.middleware');
const routes = require('./routes');
const webhookRoutes = require('./routes/webhook.routes');
const errorHandler = require('./middleware/error.middleware');
const notFoundHandler = require('./middleware/not-found.middleware');
const { clerkAuthMiddleware } = require('./middleware/auth.middleware');

const app = express();

if (config.TRUST_PROXY !== false) {
  app.set('trust proxy', config.TRUST_PROXY);
}

// Correlation IDs and structured Pino request logging
app.use(requestContextMiddleware);

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Env-driven CORS configuration
const allowedOrigins = new Set(config.CORS_ORIGINS);
if (process.env.VERCEL_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
}
const devOriginPattern = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const vercelPreviewPattern = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin)) return callback(null, true);
      if (process.env.ALLOW_VERCEL_PREVIEW_ORIGINS === 'true' && vercelPreviewPattern.test(origin)) {
        return callback(null, true);
      }
      if (config.NODE_ENV === 'development' && devOriginPattern.test(origin)) {
        return callback(null, true);
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-RepReaper-App',
      'X-Request-Id',
      'X-Idempotency-Key',
      'traceparent',
      'Accept',
    ],
    exposedHeaders: ['X-Request-Id', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
  })
);

// Request Parsing & Compression
app.use(compression());
// Clerk webhooks require the raw request body for Svix signature verification.
app.use(`${config.API_PREFIX}/webhooks`, webhookRoutes);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Distributed / memory-backed rate limit protection
app.use(config.API_PREFIX, apiLimiter);

// Verify each portal's Clerk token with that portal's own Clerk application.
app.use(clerkAuthMiddleware);

// Mount API v1 Routes
app.use(config.API_PREFIX, routes);

// 404 & Global Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
