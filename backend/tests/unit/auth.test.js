const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../../src/config/env');
const { ProfileModel } = require('../../src/models/profile.model');
const {
  requireApiAuth,
  isConfiguredSuperAdmin,
  findOrCreateProfile,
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
});
