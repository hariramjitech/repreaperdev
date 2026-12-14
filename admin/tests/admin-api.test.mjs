import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import * as adminEnv from '../src/config/env.js';
import { apiClient, setAuthTokenGetter, adminApi } from '../src/services/api.js';

describe('Admin API Client & Env Edge Cases', () => {
  test('env defaults resolve safely without Vite import.meta.env', () => {
    assert.equal(adminEnv.API_BASE_URL, '/api/v1');
    assert.equal(adminEnv.API_TIMEOUT_MS, 15000);
    assert.equal(adminEnv.ATHLETE_APP_URL, '/');
  });

  test('adminApi.getHealth targets /health with admin app header, requestId, and non-enumerable metadata', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    let capturedConfig = null;

    apiClient.defaults.adapter = async (config) => {
      capturedConfig = config;
      return {
        status: 200,
        statusText: 'OK',
        headers: { 'x-request-id': 'admin-srv-1' },
        config,
        data: {
          status: 'ONLINE',
          meta: { requestId: 'admin-srv-1' },
        },
      };
    };

    try {
      setAuthTokenGetter(async () => 'admin-jwt-token');
      const health = await adminApi.getHealth();

      const appHeader =
        typeof capturedConfig.headers.get === 'function'
          ? capturedConfig.headers.get('X-RepReaper-App')
          : capturedConfig.headers['X-RepReaper-App'];
      const reqId =
        typeof capturedConfig.headers.get === 'function'
          ? capturedConfig.headers.get('X-Request-Id')
          : capturedConfig.headers['X-Request-Id'];
      const authHeader =
        typeof capturedConfig.headers.get === 'function'
          ? capturedConfig.headers.get('Authorization')
          : capturedConfig.headers.Authorization;

      assert.equal(capturedConfig.url, '/health');
      assert.equal(appHeader, 'admin');
      assert.match(reqId, /^req_/);
      assert.equal(authHeader, 'Bearer admin-jwt-token');
      assert.equal(health.status, 'ONLINE');
      assert.equal(Object.keys(health).includes('__responseMeta'), false);
      assert.equal(health.__responseMeta.requestId, 'admin-srv-1');
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      setAuthTokenGetter(null);
    }
  });

  test('admin apiClient survives failing tokenGetter and normalizes network, timeout, and server errors', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    let errorKind = 'network';

    apiClient.defaults.adapter = async (config) => {
      if (errorKind === 'network') {
        const err = new Error('Network Error');
        err.code = 'ERR_NETWORK';
        err.config = config;
        throw err;
      }
      if (errorKind === 'timeout') {
        const err = new Error('timeout exceeded');
        err.code = 'ECONNABORTED';
        err.config = config;
        throw err;
      }
      const err = new Error('Forbidden');
      err.config = config;
      err.response = {
        status: 403,
        headers: { 'x-request-id': 'admin-403-id' },
        data: {
          success: false,
          error: { code: 'FORBIDDEN', message: 'Super Admin required' },
        },
      };
      throw err;
    };

    try {
      setAuthTokenGetter(async () => {
        throw new Error('Clerk session expired');
      });

      await assert.rejects(adminApi.getStats(), (err) => {
        assert.equal(err.status, 500);
        assert.match(err.message, /Unable to connect to service/);
        assert.match(err.requestId, /^req_/);
        return true;
      });

      errorKind = 'timeout';
      await assert.rejects(adminApi.getSystemStatus(), (err) => {
        assert.equal(err.status, 500);
        assert.match(err.message, /timed out/i);
        assert.match(err.requestId, /^req_/);
        return true;
      });

      errorKind = 'server';
      await assert.rejects(adminApi.getUsers(), (err) => {
        assert.equal(err.status, 403);
        assert.equal(err.requestId, 'admin-403-id');
        assert.equal(err.message, 'Super Admin required');
        return true;
      });
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      setAuthTokenGetter(null);
    }
  });

  test('adminApi exposes invitations, review queue, submission review, and DPDP export endpoints', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    const requests = [];
    apiClient.defaults.adapter = async (config) => {
      requests.push({ method: config.method, url: config.url, data: config.data });
      return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true, data: {} } };
    };

    try {
      setAuthTokenGetter(async () => 'admin-jwt');
      await adminApi.getInvitations();
      await adminApi.getReviewQueue('comp-1');
      await adminApi.reviewSubmission('comp-1', 'sub-1', { status: 'APPROVED' });
      await adminApi.exportUserDataDpdp('user-1');
      await adminApi.deleteUser('user-2', { reason: 'Test cleanup' });

      assert.deepEqual(
        requests.map((r) => `${String(r.method).toUpperCase()} ${r.url}`),
        [
          'GET /admin/invitations',
          'GET /competitions/comp-1/review-queue',
          'PATCH /competitions/comp-1/submissions/sub-1/review',
          'GET /admin/users/user-1/dpdp-export',
          'DELETE /admin/users/user-2',
        ]
      );
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      setAuthTokenGetter(null);
    }
  });

  test('adminApi targets admin-only catalog endpoints and forwards includePrivate competition filter', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    const requests = [];
    apiClient.defaults.adapter = async (config) => {
      requests.push({ method: config.method, url: config.url, params: config.params });
      return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true, data: {} } };
    };

    try {
      setAuthTokenGetter(async () => 'admin-jwt');
      await adminApi.getExerciseMetadata();
      await adminApi.getAdminExercises({ limit: 1 });
      await adminApi.getAdminFoods({ limit: 20 });
      await adminApi.getAdminTemplates();
      await adminApi.getCompetitions({ limit: 50, includePrivate: true });

      assert.deepEqual(
        requests.map((r) => ({ method: String(r.method).toUpperCase(), url: r.url, params: r.params })),
        [
          { method: 'GET', url: '/exercises/metadata', params: undefined },
          { method: 'GET', url: '/exercises/admin/catalog', params: { limit: 1 } },
          { method: 'GET', url: '/nutrition/admin/foods', params: { limit: 20 } },
          { method: 'GET', url: '/routines/admin/templates', params: undefined },
          { method: 'GET', url: '/competitions', params: { limit: 50, includePrivate: true } },
        ]
      );
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      setAuthTokenGetter(null);
    }
  });
});
