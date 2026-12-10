const ApiError = require('../utils/ApiError');
const {
  FeatureRegistry,
  getEffectivePlan,
  evaluateFeatureForPlan,
} = require('../constants/features.constants');

function buildFeatureLockedError(currentPlan, featureKey, registry) {
  const rule = registry[featureKey];
  return new ApiError(
    403,
    `This feature requires a ${rule?.minPlan || 'higher'} plan.`,
    'FEATURE_LOCKED',
    [{ feature: featureKey, requiredPlan: rule?.minPlan || null, currentPlan }]
  );
}

/**
 * Middleware to gate a route by subscription plan / feature flag.
 * Currently all features in FeatureRegistry default to FREE, so all authenticated users pass.
 */
function requireFeature(featureKey, registry = FeatureRegistry) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    const currentPlan = getEffectivePlan(req.user);
    const { allowed } = evaluateFeatureForPlan(currentPlan, registry[featureKey]);
    if (!allowed) {
      return next(buildFeatureLockedError(currentPlan, featureKey, registry));
    }

    return next();
  };
}

/**
 * Middleware to enforce numeric usage limits (e.g., max free routines) per plan.
 * When the plan's limit is `null`, the check is a fast no-op (unlimited).
 */
function enforceFeatureLimit(featureKey, countResolver, registry = FeatureRegistry) {
  return async (req, _res, next) => {
    try {
      if (!req.user) {
        return next(ApiError.unauthorized('Authentication required'));
      }

      const currentPlan = getEffectivePlan(req.user);
      const { allowed, limit } = evaluateFeatureForPlan(currentPlan, registry[featureKey]);
      if (!allowed) {
        return next(buildFeatureLockedError(currentPlan, featureKey, registry));
      }

      if (limit === null) {
        return next();
      }

      if (limit <= 0) {
        return next(
          new ApiError(
            403,
            `${currentPlan} tier limit reached for ${featureKey} (0/${limit}).`,
            'FEATURE_LIMIT_REACHED',
            [{ feature: featureKey, limit, currentUsage: 0, currentPlan }]
          )
        );
      }

      const currentUsage = await countResolver(req);
      if (currentUsage >= limit) {
        return next(
          new ApiError(
            403,
            `${currentPlan} tier limit reached for ${featureKey} (${currentUsage}/${limit}).`,
            'FEATURE_LIMIT_REACHED',
            [{ feature: featureKey, limit, currentUsage, currentPlan }]
          )
        );
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  requireFeature,
  enforceFeatureLimit,
};
