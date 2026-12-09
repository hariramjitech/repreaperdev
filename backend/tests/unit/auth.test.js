const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../src/config/env');
const { ProfileModel } = require('../../src/models/profile.model');
const { UserModel } = require('../../src/models/user.model');
const {
  requireApiAuth,
  isConfiguredSuperAdmin,
  findOrCreateProfile,
  findUserByClerkIdentity,
  linkClerkIdentity,
  resolveClerkProvider,
  requireRole,
} = require('../../src/middleware/auth.middleware');

test('reuses a profile created by a concurrent auth request', async () => {
  const originalFindOne = ProfileModel.findOne;
  const originalCreate = ProfileModel.create;
  const profile = { userId: 'user-id' };
  let lookupCount = 0;
  ProfileModel.findOne = async () => {
    lookupCount += 1;
    return lookupCount === 1 ? null : profile;
  };
  ProfileModel.create = async () => {
    const error = new Error('Duplicate profile');
    error.code = 11000;
    throw error;
  };

  try {
    const result = await findOrCreateProfile({ userId: 'user-id', clerkId: 'clerk-id' });
    assert.equal(result, profile);
  } finally {
    ProfileModel.findOne = originalFindOne;
    ProfileModel.create = originalCreate;
  }
});

test('recognizes configured super-admin identities by Clerk ID or email', () => {
  const originalIds = config.ADMIN_CLERK_USER_IDS;
  const originalEmails = config.SUPER_ADMIN_EMAILS;
  config.ADMIN_CLERK_USER_IDS = ['user_admin_123'];
  config.SUPER_ADMIN_EMAILS = ['owner@example.test'];

  try {
    assert.equal(isConfiguredSuperAdmin('user_admin_123', 'other@example.test'), true);
    assert.equal(isConfiguredSuperAdmin('user_other', 'Owner@Example.Test'), true);
    assert.equal(isConfiguredSuperAdmin('user_other', 'other@example.test'), false);
  } finally {
    config.ADMIN_CLERK_USER_IDS = originalIds;
    config.SUPER_ADMIN_EMAILS = originalEmails;
  }
});

test('selects the Clerk application assigned to the portal request', () => {
  const originalAdminOrigin = config.ADMIN_CLIENT_ORIGIN;
  config.ADMIN_CLIENT_ORIGIN = 'http://localhost:5174';

  try {
    assert.equal(
      resolveClerkProvider({ headers: { 'x-repreaper-app': 'admin' } }),
      'admin'
    );
    assert.equal(
      resolveClerkProvider({ headers: { origin: 'http://localhost:5174' } }),
      'admin'
    );
    assert.equal(
      resolveClerkProvider({ headers: { origin: 'http://localhost:5173' } }),
      'athlete'
    );
  } finally {
    config.ADMIN_CLIENT_ORIGIN = originalAdminOrigin;
  }
});

test('finds an account linked to the requested Clerk application identity', async () => {
  const originalFindOne = UserModel.findOne;
  const expectedUser = { clerkId: 'user_athlete' };
  let query;
  UserModel.findOne = async (value) => {
    query = value;
    return expectedUser;
  };

  try {
    const result = await findUserByClerkIdentity('user_admin', 'admin');
    assert.equal(result, expectedUser);
    assert.deepEqual(query, {
      $or: [
        { clerkIdentities: { $elemMatch: { provider: 'admin', clerkId: 'user_admin' } } },
        { clerkId: 'user_admin', clerkProvider: 'admin' },
      ],
    });
  } finally {
    UserModel.findOne = originalFindOne;
  }
});

test('links a second Clerk identity to an existing account once', async () => {
  let saveCount = 0;
  const user = {
    clerkId: 'user_athlete',
    clerkProvider: 'athlete',
    clerkIdentities: [],
    save: async () => {
      saveCount += 1;
    },
  };

  await linkClerkIdentity(user, 'user_admin', 'admin');
  await linkClerkIdentity(user, 'user_admin', 'admin');

  assert.deepEqual(user.clerkIdentities, [{ provider: 'admin', clerkId: 'user_admin' }]);
  assert.equal(saveCount, 1);
});

test.describe('Auth Middleware Verification', () => {
  test('rejects unauthenticated request with 401', () => {
    const req = { headers: {} };
    let errorPassed = null;
    requireApiAuth(req, {}, (err) => {
      errorPassed = err;
    });

    assert.ok(errorPassed, 'Expected error for unauthenticated request');
    assert.equal(errorPassed.statusCode, 401);
  });

  test('accepts Clerk branded function req.auth()', () => {
    const req = {
      headers: {},
      auth: () => ({ userId: 'user_clerk_func_123', sessionId: 'sess_123' }),
    };

    let nextCalled = false;
    requireApiAuth(req, {}, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.auth.userId, 'user_clerk_func_123');
    assert.equal(req.userId, 'user_clerk_func_123');
  });

  test('accepts Clerk decorated object req.auth', () => {
    const req = {
      headers: {},
      auth: { userId: 'user_clerk_obj_456' },
    };

    let nextCalled = false;
    requireApiAuth(req, {}, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.auth.userId, 'user_clerk_obj_456');
  });

  test('does not trust unverified bearer token claims', () => {
    // Standard mock JWT with future exp
    const payload = {
      sub: 'user_clerk_jwt_789',
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const b64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
    const token = `eyJhbGciOiJIUzI1NiJ9.${b64Payload}.mock_sig`;

    const req = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    };

    let nextCalled = false;
    requireApiAuth(req, {}, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.userId, undefined);
  });

  test('does not accept the removed static admin key', () => {
    const req = {
      headers: {
        'x-admin-key': 'repreaper_admin_secret_key_2026',
      },
    };
    let errorPassed = null;

    requireApiAuth(req, {}, (err) => {
      errorPassed = err;
    });

    assert.equal(errorPassed?.statusCode, 401);
    assert.equal(req.userId, undefined);
  });

  test('does not trust a development origin as authentication', () => {
    const req = {
      headers: {
        origin: 'http://localhost:5174',
      },
    };
    let errorPassed = null;

    requireApiAuth(req, {}, (err) => {
      errorPassed = err;
    });

    assert.equal(errorPassed?.statusCode, 401);
    assert.equal(req.userId, undefined);
  });

  test('requireRole rejects athlete even with spoofed x-repreaper-app admin header (RR-505)', () => {
    const req = {
      headers: {
        'x-repreaper-app': 'admin',
      },
      user: {
        _id: 'user_athlete_123',
        role: 'ATHLETE',
      },
    };

    const adminGuard = requireRole('ADMIN', 'SUPER_ADMIN');
    let errorPassed = null;

    try {
      adminGuard(req, {}, (err) => {
        errorPassed = err;
      });
    } catch (err) {
      errorPassed = err;
    }

    assert.ok(errorPassed, 'Expected error for athlete accessing admin route');
    assert.equal(errorPassed.statusCode, 403);
    assert.match(errorPassed.message, /Access denied/);
  });

  test('requireRole strictly checks database user role and allows verified admin', () => {
    const req = {
      headers: {},
      user: {
        _id: 'user_admin_123',
        role: 'ADMIN',
      },
    };

    const adminGuard = requireRole('ADMIN', 'SUPER_ADMIN');
    let nextCalled = false;

    adminGuard(req, {}, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });
});

test('syncUser hydrates existing user document so user.save() succeeds', async () => {
  const { syncUser } = require('../../src/controllers/auth.controller');
  const progressionService = require('../../src/services/progression.service');
  const originalFindOne = UserModel.findOne;
  const originalProfileFindOne = ProfileModel.findOne;
  const originalReconcile = progressionService.reconcileProfileFromLedger;

  let leanCalled = false;
  let userSaveCalled = false;
  const userDoc = {
    _id: '507f1f77bcf86cd799439011',
    clerkId: 'user_existing_123',
    clerkProvider: 'athlete',
    email: 'athlete@example.com',
    firstName: 'Alex',
    lastName: 'Reaper',
    role: 'ATHLETE',
    status: 'ACTIVE',
    save: async function () {
      userSaveCalled = true;
      return this;
    },
  };
  const profileDoc = {
    _id: '507f1f77bcf86cd799439012',
    userId: userDoc._id,
    displayName: 'Alex Reaper',
    timezone: 'UTC',
    totalXp: 0,
    currentLevel: 1,
    reaperRank: 'TRAINEE',
    save: async function () {
      return this;
    },
  };

  UserModel.findOne = () => {
    const query = Promise.resolve(userDoc);
    query.lean = () => {
      leanCalled = true;
      return Promise.resolve({ ...userDoc, save: undefined });
    };
    return query;
  };
  ProfileModel.findOne = async () => profileDoc;
  progressionService.reconcileProfileFromLedger = async (_uid, opts) => opts.profile;

  const req = {
    auth: { userId: 'user_existing_123' },
    clerkProvider: 'athlete',
    clerkClient: {
      users: {
        getUser: async () => ({
          primaryEmailAddressId: 'em_1',
          emailAddresses: [{ id: 'em_1', emailAddress: 'athlete@example.com', verification: { status: 'verified' } }],
          firstName: 'Alex',
          lastName: 'Reaper',
          imageUrl: null,
        }),
      },
    },
    body: {},
  };
  let statusCode = null;
  let bodyPayload = null;
  try {
    await new Promise((resolve, reject) => {
      const res = {
        status(code) {
          statusCode = code;
          return this;
        },
        json(payload) {
          bodyPayload = payload;
          resolve(payload);
          return payload;
        },
      };
      syncUser(req, res, (err) => {
        if (err) reject(err);
      });
    });
    assert.equal(leanCalled, false);
    assert.equal(userSaveCalled, true);
    assert.equal(statusCode, 200);
    assert.equal(bodyPayload.success, true);
  } finally {
    UserModel.findOne = originalFindOne;
    ProfileModel.findOne = originalProfileFindOne;
    progressionService.reconcileProfileFromLedger = originalReconcile;
  }
});

test('errorHandler overrides Cache-Control to no-store on error responses', () => {
  const errorHandler = require('../../src/middleware/error.middleware');
  const ApiError = require('../../src/utils/ApiError');
  const headers = { 'Cache-Control': 'public, max-age=60, s-maxage=300' };
  let statusCode = null;
  const res = {
    set(key, val) {
      headers[key] = val;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      return payload;
    },
  };
  const req = { method: 'GET', originalUrl: '/api/v1/exercises/bad-id' };

  errorHandler(ApiError.badRequest('Invalid id'), req, res, () => {});
  assert.equal(statusCode, 400);
  assert.equal(headers['Cache-Control'], 'no-store');
});
