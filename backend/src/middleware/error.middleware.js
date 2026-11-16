const ApiError = require('../utils/ApiError');
const config = require('../config/env');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || [];

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      issue: e.message,
    }));
  }

  // Handle Mongoose Duplicate Key error (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `Duplicate value entered for ${field}.`;
    details = [{ field, issue: `${field} already exists.` }];
  }

  // Handle CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_IDENTIFIER';
    message = `Invalid format for ${err.path}`;
    details = [{ field: err.path, issue: 'Must be a valid identifier' }];
  }

  // Handle Clerk authorization errors
  if (err.status === 401 || err.clerkError) {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = err.message || 'Authentication failed';
  }

  const response = {
    success: false,
    error: {
      code,
      message,
      ...(details.length > 0 && { details }),
    },
    meta: {
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method,
    },
  };

  if (statusCode >= 500) {
    console.error(`[Error Handler 500] ${req.method} ${req.originalUrl}:`, err);
  }

  return res.status(statusCode).json(response);
};

module.exports = errorHandler;
