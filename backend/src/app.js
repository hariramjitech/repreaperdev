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
const ApiError = require('./utils/ApiError');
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

// Distributed / memory-backed rate limit protection (applies to webhooks too)
app.use(config.API_PREFIX, apiLimiter);

// Request Parsing & Compression
app.use(compression());
// Clerk webhooks require the raw request body for Svix signature verification.
app.use(`${config.API_PREFIX}/webhooks`, webhookRoutes);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Strip MongoDB operator keys ($...) and prototype-pollution keys from inputs
function sanitizePlainValue(value) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = sanitizePlainValue(value[i]);
    }
    return value;
  }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        delete value[key];
      } else {
        value[key] = sanitizePlainValue(value[key]);
      }
    }
  }
  return value;
}

app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') sanitizePlainValue(req.body);
  if (req.query && typeof req.query === 'object') sanitizePlainValue(req.query);
  if (req.params && typeof req.params === 'object') sanitizePlainValue(req.params);
  next();
});

// Fail cleanly on serverless DB connection outages while keeping /health responsive
app.use(config.API_PREFIX, (req, _res, next) => {
  if (req.dbUnavailable && req.path !== '/health') {
    return next(
      ApiError.serviceUnavailable(
        'Database service is temporarily unavailable.',
        'SERVICE_UNAVAILABLE'
      )
    );
  }
  return next();
});

// Verify each portal's Clerk token with that portal's own Clerk application.
app.use(clerkAuthMiddleware);

// Mount API v1 Routes
app.use(config.API_PREFIX, routes);

// 404 & Global Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
