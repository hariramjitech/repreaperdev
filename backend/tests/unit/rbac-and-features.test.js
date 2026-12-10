const test = require('node:test');
const assert = require('node:assert/strict');
const {
  UserRoles,
  Permissions,
  getPermissionsForRole,
  hasRoleOrHigher,
  hasPermission,
} = require('../../src/constants/roles.constants');
const {
  requireMinRole,
  requirePermission,
} = require('../../src/middleware/auth.middleware');
const {
  PlanTiers,
  SubscriptionStatuses,
  FeatureKeys,
  getEffectivePlan,
  canAccessFeature,
  getFeatureLimit,
  getUserEntitlements,
} = require('../../src/constants/features.constants');
const {
  requireFeature,
  enforceFeatureLimit,
} = require('../../src/middleware/featureGate.middleware');
const config = require('../../src/config/env');
const { enqueueWorkoutPostProcess } = require('../../src/queues/workoutQueue');

test('RBAC role hierarchy and permissions enforce least privilege', () => {
  assert.equal(hasRoleOrHigher(UserRoles.COACH, UserRoles.ORGANIZER), true);
  assert.equal(hasRoleOrHigher(UserRoles.ATHLETE, UserRoles.COACH), false);

  assert.equal(hasPermission({ role: UserRoles.ATHLETE }, Permissions.WORKOUT_WRITE), true);
  assert.equal(hasPermission({ role: UserRoles.ATHLETE }, Permissions.ADMIN_ACCESS), false);
  assert.equal(hasPermission({ role: UserRoles.ADMIN }, Permissions.ADMIN_ROLES_MANAGE), false);
  assert.equal(hasPermission({ role: UserRoles.SUPER_ADMIN }, Permissions.ADMIN_ROLES_MANAGE), true);
  assert.equal(Object.isFrozen(getPermissionsForRole(UserRoles.ATHLETE)), true);
});

test('requireMinRole and requirePermission block unauthorized roles and allow authorized roles', () => {
  const minCoach = requireMinRole(UserRoles.COACH);
  assert.throws(() => minCoach({ user: { role: UserRoles.ATHLETE } }, {}, () => {}), (err) => err.statusCode === 403);

  let passed = false;
  minCoach({ user: { role: UserRoles.ADMIN } }, {}, () => {
    passed = true;
  });
  assert.equal(passed, true);

  const permCheck = requirePermission(Permissions.COMPETITION_MANAGE);
  assert.throws(() => permCheck({ user: { role: UserRoles.ATHLETE } }, {}, () => {}), (err) => err.statusCode === 403);

  let permPassed = false;
  permCheck({ user: { role: UserRoles.ORGANIZER } }, {}, () => {
    permPassed = true;
  });
  assert.equal(permPassed, true);
});

test('default FeatureRegistry keeps all features unlocked and unlimited on FREE plan', () => {
  const freeUser = { role: UserRoles.ATHLETE, plan: PlanTiers.FREE };
  const entitlements = getUserEntitlements(freeUser);

  assert.equal(entitlements.plan, PlanTiers.FREE);
  for (const key of Object.values(FeatureKeys)) {
    assert.equal(entitlements.features[key].allowed, true);
    assert.equal(entitlements.features[key].limit, null);
  }
});

test('requireFeature and enforceFeatureLimit block when a custom registry enables gating or caps', async () => {
  const testRegistry = {
    [FeatureKeys.AI_COACH]: {
      enabled: true,
      minPlan: PlanTiers.PRO,
      limits: { [PlanTiers.FREE]: 0, [PlanTiers.PRO]: 50 },
    },
    [FeatureKeys.CUSTOM_ROUTINES]: {
      enabled: true,
      minPlan: PlanTiers.FREE,
      limits: { [PlanTiers.FREE]: 3, [PlanTiers.PRO]: null },
    },
  };

  const freeUser = {
    role: UserRoles.ATHLETE,
    plan: PlanTiers.FREE,
    subscriptionStatus: SubscriptionStatuses.NONE,
  };
  const proUser = {
    role: UserRoles.ATHLETE,
    plan: PlanTiers.PRO,
    subscriptionStatus: SubscriptionStatuses.ACTIVE,
  };

  assert.equal(canAccessFeature(freeUser, FeatureKeys.AI_COACH, testRegistry), false);
  assert.equal(canAccessFeature(proUser, FeatureKeys.AI_COACH, testRegistry), true);
  assert.equal(getFeatureLimit(freeUser, FeatureKeys.CUSTOM_ROUTINES, testRegistry), 3);
  assert.equal(getFeatureLimit(proUser, FeatureKeys.CUSTOM_ROUTINES, testRegistry), null);

  let blockedErr = null;
  requireFeature(FeatureKeys.AI_COACH, testRegistry)({ user: freeUser }, {}, (err) => {
    blockedErr = err;
  });
  assert.equal(blockedErr.statusCode, 403);
  assert.equal(blockedErr.code, 'FEATURE_LOCKED');

  let limitErr = null;
  await enforceFeatureLimit(FeatureKeys.CUSTOM_ROUTINES, async () => 3, testRegistry)(
    { user: freeUser },
    {},
    (err) => {
      limitErr = err;
    }
  );
  assert.equal(limitErr.statusCode, 403);
  assert.equal(limitErr.code, 'FEATURE_LIMIT_REACHED');

  let proPassed = false;
  await enforceFeatureLimit(FeatureKeys.CUSTOM_ROUTINES, async () => 99, testRegistry)(
    { user: proUser },
    {},
    (err) => {
      if (!err) proPassed = true;
    }
  );
  assert.equal(proPassed, true);

  let lockedByLimitErr = null;
  let resolverCalled = false;
  await enforceFeatureLimit(
    FeatureKeys.AI_COACH,
    async () => {
      resolverCalled = true;
      return 0;
    },
    testRegistry
  )({ user: freeUser }, {}, (err) => {
    lockedByLimitErr = err;
  });
  assert.equal(resolverCalled, false);
  assert.equal(lockedByLimitErr.code, 'FEATURE_LOCKED');

  let proLimitErr = null;
  await enforceFeatureLimit(FeatureKeys.AI_COACH, async () => 50, testRegistry)(
    { user: proUser },
    {},
    (err) => {
      proLimitErr = err;
    }
  );
  assert.equal(proLimitErr.code, 'FEATURE_LIMIT_REACHED');
  assert.match(proLimitErr.message, /^PRO tier limit reached/);

  const zeroLimitRegistry = {
    [FeatureKeys.CUSTOM_ROUTINES]: {
      enabled: true,
      minPlan: PlanTiers.FREE,
      limits: { [PlanTiers.FREE]: 0 },
    },
  };
  let zeroResolverCalled = false;
  let zeroLimitErr = null;
  await enforceFeatureLimit(
    FeatureKeys.CUSTOM_ROUTINES,
    async () => {
      zeroResolverCalled = true;
      return 0;
    },
    zeroLimitRegistry
  )({ user: freeUser }, {}, (err) => {
    zeroLimitErr = err;
  });
  assert.equal(zeroResolverCalled, false);
  assert.equal(zeroLimitErr.code, 'FEATURE_LIMIT_REACHED');
});

test('getEffectivePlan grants COACH_PRO to admins and treats invalid planExpiresAt as FREE', () => {
  assert.equal(getEffectivePlan({ role: UserRoles.ADMIN }), PlanTiers.COACH_PRO);
  assert.equal(getEffectivePlan({ role: UserRoles.SUPER_ADMIN }), PlanTiers.COACH_PRO);

  const invalidExpiryUser = {
    role: UserRoles.ATHLETE,
    plan: PlanTiers.PRO,
    subscriptionStatus: SubscriptionStatuses.ACTIVE,
    planExpiresAt: 'not-a-valid-date',
  };
  assert.equal(getEffectivePlan(invalidExpiryUser), PlanTiers.FREE);
});

test('enqueueWorkoutPostProcess falls back to in-process when REDIS_URL is malformed', async () => {
  const originalRedisUrl = config.REDIS_URL;
  const originalNodeEnv = config.NODE_ENV;
  config.REDIS_URL = 'not-a-valid-url';
  config.NODE_ENV = 'development';

  try {
    const result = await enqueueWorkoutPostProcess({ eventType: 'NOOP_EVENT' });
    assert.equal(result.queued, false);
    assert.equal(result.driver, 'in-process');
  } finally {
    config.REDIS_URL = originalRedisUrl;
    config.NODE_ENV = originalNodeEnv;
  }
});
