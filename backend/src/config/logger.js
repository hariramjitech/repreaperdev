const crypto = require('crypto');
const pino = require('pino');
const config = require('./env');

const logger = pino({
  level: config.LOG_LEVEL,
  base: {
    service: 'repreaper-api',
    env: config.NODE_ENV,
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'headers.authorization',
      'headers.cookie',
      '*.password',
      '*.token',
      '*.secret',
    ],
    censor: '[REDACTED]',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

function extractRequestId(req) {
  const incoming =
    (typeof req.get === 'function' ? req.get('x-request-id') : req.headers?.['x-request-id']) ||
    (typeof req.get === 'function' ? req.get('traceparent') : req.headers?.traceparent);
  if (incoming && typeof incoming === 'string' && incoming.trim().length > 0) {
    return incoming.trim().slice(0, 128);
  }
  return `req_${crypto.randomUUID()}`;
}

function requestContextMiddleware(req, res, next) {
  const startNs = process.hrtime.bigint();
  const requestId = extractRequestId(req);
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  req.log = logger.child({ requestId });

  res.on('finish', () => {
    if (config.NODE_ENV === 'test') return;
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    req.log[level](
      {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      },
      'HTTP request completed'
    );
  });

  next();
}

module.exports = {
  logger,
  requestContextMiddleware,
};
