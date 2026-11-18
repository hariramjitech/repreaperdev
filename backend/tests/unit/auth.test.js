const test = require('node:test');
const assert = require('node:assert/strict');
const { requireApiAuth } = require('../../src/middleware/auth.middleware');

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
