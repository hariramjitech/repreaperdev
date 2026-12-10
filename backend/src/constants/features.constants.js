const { UserRoles } = require('./roles.constants');

const PlanTiers = {
  FREE: 'FREE',
  PRO: 'PRO',
  ELITE: 'ELITE',
  COACH_PRO: 'COACH_PRO',
};

const SubscriptionStatuses = {
  NONE: 'NONE',
  ACTIVE: 'ACTIVE',
  TRIALING: 'TRIALING',
  PAST_DUE: 'PAST_DUE',
  CANCELED: 'CANCELED',
};

const PlanHierarchy = {
  [PlanTiers.FREE]: 0,
  [PlanTiers.PRO]: 10,
  [PlanTiers.ELITE]: 20,
  [PlanTiers.COACH_PRO]: 30,
};

const FeatureKeys = {
  AI_COACH: 'AI_COACH',
  PROGRESSIVE_OVERLOAD_ANALYTICS: 'PROGRESSIVE_OVERLOAD_ANALYTICS',
  NUTRITION_ANALYTICS: 'NUTRITION_ANALYTICS',
  CUSTOM_ROUTINES: 'CUSTOM_ROUTINES',
  COMPETITION_HOSTING: 'COMPETITION_HOSTING',
  COACH_ROSTER: 'COACH_ROSTER',
  DATA_EXPORT: 'DATA_EXPORT',
};

/**
 * Central feature & quota registry.
 * Currently all features default to FREE with `null` (unlimited) limits so nothing is paywalled.
 * To gate a feature later, change `minPlan` (e.g., PlanTiers.PRO) or set a numeric `limits.FREE` cap.
 */
const FeatureRegistry = {
  [FeatureKeys.AI_COACH]: {
    enabled: true,
    minPlan: PlanTiers.FREE,
    limits: {
      [PlanTiers.FREE]: null,
      [PlanTiers.PRO]: null,
      [PlanTiers.ELITE]: null,
      [PlanTiers.COACH_PRO]: null,
    },
  },
  [FeatureKeys.PROGRESSIVE_OVERLOAD_ANALYTICS]: {
    enabled: true,
    minPlan: PlanTiers.FREE,
    limits: {
      [PlanTiers.FREE]: null,
      [PlanTiers.PRO]: null,
      [PlanTiers.ELITE]: null,
      [PlanTiers.COACH_PRO]: null,
    },
  },
  [FeatureKeys.NUTRITION_ANALYTICS]: {
    enabled: true,
    minPlan: PlanTiers.FREE,
    limits: {
      [PlanTiers.FREE]: null,
      [PlanTiers.PRO]: null,
      [PlanTiers.ELITE]: null,
      [PlanTiers.COACH_PRO]: null,
    },
  },
  [FeatureKeys.CUSTOM_ROUTINES]: {
    enabled: true,
    minPlan: PlanTiers.FREE,
    limits: {
      [PlanTiers.FREE]: null,
      [PlanTiers.PRO]: null,
      [PlanTiers.ELITE]: null,
      [PlanTiers.COACH_PRO]: null,
    },
  },
  [FeatureKeys.COMPETITION_HOSTING]: {
    enabled: true,
    minPlan: PlanTiers.FREE,
    limits: {
      [PlanTiers.FREE]: null,
      [PlanTiers.PRO]: null,
      [PlanTiers.ELITE]: null,
      [PlanTiers.COACH_PRO]: null,
    },
  },
  [FeatureKeys.COACH_ROSTER]: {
    enabled: true,
    minPlan: PlanTiers.FREE,
    limits: {
      [PlanTiers.FREE]: null,
      [PlanTiers.PRO]: null,
      [PlanTiers.ELITE]: null,
      [PlanTiers.COACH_PRO]: null,
    },
  },
  [FeatureKeys.DATA_EXPORT]: {
    enabled: true,
    minPlan: PlanTiers.FREE,
    limits: {
      [PlanTiers.FREE]: null,
      [PlanTiers.PRO]: null,
      [PlanTiers.ELITE]: null,
      [PlanTiers.COACH_PRO]: null,
    },
  },
};

const ACTIVE_SUBSCRIPTION_STATUSES = new Set([
  SubscriptionStatuses.ACTIVE,
  SubscriptionStatuses.TRIALING,
]);

function getEffectivePlan(user) {
  if (!user) return PlanTiers.FREE;
  if (user.role === UserRoles.ADMIN || user.role === UserRoles.SUPER_ADMIN) {
    return PlanTiers.COACH_PRO;
  }
  const plan = user.plan && PlanHierarchy[user.plan] !== undefined ? user.plan : PlanTiers.FREE;
  if (plan === PlanTiers.FREE) return PlanTiers.FREE;

  const status = user.subscriptionStatus || SubscriptionStatuses.NONE;
  if (!ACTIVE_SUBSCRIPTION_STATUSES.has(status)) {
    return PlanTiers.FREE;
  }
  if (user.planExpiresAt) {
    const expiresAtMs =
      user.planExpiresAt instanceof Date
        ? user.planExpiresAt.getTime()
        : Date.parse(user.planExpiresAt);
    if (Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now()) {
      return PlanTiers.FREE;
    }
  }
  return plan;
}

function evaluateFeatureForPlan(effectivePlan, rule) {
  if (!rule || rule.enabled === false) {
    return { allowed: false, limit: 0 };
  }
  const currentRank = PlanHierarchy[effectivePlan] ?? 0;
  const requiredRank = PlanHierarchy[rule.minPlan] ?? 0;
  if (currentRank < requiredRank) {
    return { allowed: false, limit: 0 };
  }
  const limit = rule.limits?.[effectivePlan];
  return { allowed: true, limit: limit === undefined ? null : limit };
}

function canAccessFeature(user, featureKey, registry = FeatureRegistry) {
  return evaluateFeatureForPlan(getEffectivePlan(user), registry[featureKey]).allowed;
}

function getFeatureLimit(user, featureKey, registry = FeatureRegistry) {
  return evaluateFeatureForPlan(getEffectivePlan(user), registry[featureKey]).limit;
}

function getUserEntitlements(user, registry = FeatureRegistry) {
  const effectivePlan = getEffectivePlan(user);
  const features = {};
  for (const [key, rule] of Object.entries(registry)) {
    const { allowed, limit } = evaluateFeatureForPlan(effectivePlan, rule);
    features[key] = {
      allowed,
      limit,
      minPlan: rule.minPlan,
    };
  }
  return {
    plan: effectivePlan,
    features,
  };
}

module.exports = {
  PlanTiers,
  SubscriptionStatuses,
  PlanHierarchy,
  FeatureKeys,
  FeatureRegistry,
  getEffectivePlan,
  evaluateFeatureForPlan,
  canAccessFeature,
  getFeatureLimit,
  getUserEntitlements,
};
