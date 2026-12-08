const ApiError = require('../utils/ApiError');

/**
 * Standard Zod Request Validation Middleware
 */
const validate = (schema) => (req, res, next) => {
  try {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.filter((p) => p !== 'body').join('.') || 'body',
        issue: issue.message,
      }));
      return next(ApiError.badRequest('Request payload failed schema validation', details, 'VALIDATION_ERROR'));
    }

    req.validated = {
      ...(req.validated || {}),
      ...result.data,
    };
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = validate;
