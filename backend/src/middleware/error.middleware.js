const ApiError = require('../utils/ApiError');
const config = require('../config/env');

const errorHandler = (err, req, res, _next) => {
  const safeErr = err && typeof err === 'object' ? err : {};
  let statusCode = safeErr.statusCode || safeErr.status || 500;
  let code = safeErr.code || 'INTERNAL_SERVER_ERROR';
  let message = safeErr.message || 'An unexpected server error occurred.';
  let details = safeErr.details || [];

  // Handle Mongoose validation errors
  if (safeErr.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = Object.values(safeErr.errors || {}).map((e) => ({
      field: e.path,
      issue: e.message,
    }));
  }

  // Handle Mongoose Duplicate Key error (E11000)
  if (safeErr.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const field = Object.keys(safeErr.keyPattern || {})[0] || 'field';
    message = `Duplicate value entered for ${field}.`;
    details = [{ field, issue: `${field} already exists.` }];
  }

  // Handle CastError (invalid ObjectId)
  if (safeErr.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_IDENTIFIER';
    message = `Invalid format for ${safeErr.path}`;
    details = [{ field: safeErr.path, issue: 'Must be a valid identifier' }];
  }

  // Handle Clerk authorization errors
  if (safeErr.status === 401 || safeErr.clerkError) {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = safeErr.message || 'Authentication failed';
  }

  if (statusCode >= 500 && config.NODE_ENV === 'production' && !(safeErr instanceof ApiError)) {
    message = 'An unexpected server error occurred.';
  }

  const response = {
    success: false,
    error: {
      code,
      message,
      ...(details.length > 0 && { details }),
    },
    meta: {
      ...(req.requestId ? { requestId: req.requestId } : {}),
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method,
    },
  };

  if (statusCode >= 500) {
    if (req.log) {
      req.log.error({ err, statusCode }, 'Unhandled server error');
    } else {
      console.error(`[Error Handler 500] ${req.method} ${req.originalUrl}:`, err);
    }
  }

  if (typeof res.set === 'function') {
    res.set('Cache-Control', 'no-store');
  }

  return res.status(statusCode).json(response);
};

module.exports = errorHandler;
