const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const { logger, requestContextMiddleware } = require('./config/logger');
const { apiLimiter } = require('./middleware/rateLimit.middleware');
const routes = require('./routes');
const webhookRoutes = require('./routes/webhook.routes');
const ApiError = require('./utils/ApiError');
const errorHandler = require('./middleware/error.middleware');
const notFoundHandler = require('./middleware/not-found.middleware');
const { clerkAuthMiddleware } = require('./middleware/auth.middleware');

const app = express();
app.disable('x-powered-by');

const trustProxyValue =
  process.env.VERCEL && config.TRUST_PROXY === false ? 1 : config.TRUST_PROXY;
if (trustProxyValue !== false) {
  app.set('trust proxy', trustProxyValue);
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

function warnOnProductionPreviewCors(envConfig = config, log = logger) {
  if (envConfig.NODE_ENV === 'production' && envConfig.ALLOW_VERCEL_PREVIEW_ORIGINS) {
    log.warn(
      {
        nodeEnv: envConfig.NODE_ENV,
        allowVercelPreviewOrigins: true,
      },
      '[Security Warning] ALLOW_VERCEL_PREVIEW_ORIGINS is true in production; wildcard *.vercel.app preview origins are allowed by CORS.'
    );
    return true;
  }
  return false;
}

warnOnProductionPreviewCors();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin)) return callback(null, true);
      if (config.ALLOW_VERCEL_PREVIEW_ORIGINS && vercelPreviewPattern.test(origin)) {
        return callback(null, true);
      }
      if (config.NODE_ENV === 'development' && devOriginPattern.test(origin)) {
        return callback(null, true);
      }
      logger.warn({ origin }, 'CORS origin rejected');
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
    exposedHeaders: ['X-Request-Id', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After'],
  })
);

// Distributed / memory-backed rate limit protection (applies to webhooks too)
app.use(config.API_PREFIX, apiLimiter);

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

// Request Parsing & Compression
app.use(compression());
// Clerk webhooks require the raw request body for Svix signature verification.
app.use(`${config.API_PREFIX}/webhooks`, webhookRoutes);
app.use(`${config.API_PREFIX}/media/upload`, express.json({ limit: '15mb' }));
app.use(`${config.API_PREFIX}/exercises/requests`, express.json({ limit: '5mb' }));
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
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null) {
      for (const key of Object.keys(value)) {
        if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
          delete value[key];
        } else {
          value[key] = sanitizePlainValue(value[key]);
        }
      }
    }
  }
  return value;
}

app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') sanitizePlainValue(req.body);
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizePlainValue({ ...req.query });
    Object.defineProperty(req, 'query', {
      value: sanitizedQuery,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  if (req.params && typeof req.params === 'object') sanitizePlainValue(req.params);
  next();
});

// Verify each portal's Clerk token with that portal's own Clerk application.
app.use(clerkAuthMiddleware);

// Mount API v1 Routes
app.use(config.API_PREFIX, routes);

// 404 & Global Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

app.warnOnProductionPreviewCors = warnOnProductionPreviewCors;

module.exports = app;
