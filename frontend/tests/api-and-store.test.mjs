import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import * as envConfig from '../src/config/env.js';
import * as apiModule from '../src/services/api.js';
import apiClient, { setAuthReady, setTokenProvider } from '../src/services/api.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => {
      store.set(key, String(val));
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('Frontend API Client & Store Edge Cases', () => {
  test('env defaults stay safe outside Vite browser runtime and omit deprecated aiService', () => {
    assert.equal(envConfig.API_BASE_URL, '/api/v1');
    assert.equal(envConfig.API_TIMEOUT_MS, 15000);
    assert.equal(envConfig.ADMIN_APP_URL, '');
    assert.equal(apiModule.aiService, undefined);
    assert.ok(apiModule.workoutService);
    assert.ok(apiModule.leaderboardService);
  });

  test('apiClient waits cleanly for auth readiness on cold boot, injects correlation headers, and unwraps responseMeta', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    const originalWindow = globalThis.window;

    let observedConfig = null;
    apiClient.defaults.adapter = async (config) => {
      observedConfig = config;
      return {
        status: 200,
        statusText: 'OK',
        headers: { 'x-request-id': 'srv-corr-123' },
        config,
        data: {
          success: true,
          data: { streak: 7 },
          meta: { requestId: 'srv-corr-123' },
        },
      };
    };

    try {
      setAuthReady(false);
      setTokenProvider(async () => 'clerk-cold-token');

      const pendingRequest = apiClient.get('/profile/me');
      setTimeout(() => setAuthReady(true), 20);
      const body = await pendingRequest;

      const reqId =
        typeof observedConfig.headers.get === 'function'
          ? observedConfig.headers.get('X-Request-Id')
          : observedConfig.headers['X-Request-Id'];
      const traceparent =
        typeof observedConfig.headers.get === 'function'
          ? observedConfig.headers.get('traceparent')
          : observedConfig.headers.traceparent;
      const authHeader =
        typeof observedConfig.headers.get === 'function'
          ? observedConfig.headers.get('Authorization')
          : observedConfig.headers.Authorization;

      assert.ok(reqId);
      assert.match(traceparent, /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
      assert.equal(authHeader, 'Bearer clerk-cold-token');
      assert.deepEqual(body, {
        success: true,
        data: { streak: 7 },
        meta: { requestId: 'srv-corr-123' },
      });
      assert.equal(Object.keys(body).includes('__responseMeta'), false);
      assert.deepEqual(body.__responseMeta, {
        status: 200,
        requestId: 'srv-corr-123',
        envelopeMeta: { requestId: 'srv-corr-123' },
      });
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      setTokenProvider(null);
      setAuthReady(true);
      globalThis.window = originalWindow;
    }
  });

  test('apiClient falls back to window.Clerk token when tokenProvider throws and maps errors with requestId', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    const originalWindow = globalThis.window;

    let observedAuth = null;
    let mode = 'success';
    apiClient.defaults.adapter = async (config) => {
      observedAuth =
        typeof config.headers.get === 'function'
          ? config.headers.get('Authorization')
          : config.headers.Authorization;

      if (mode === 'network') {
        const err = new Error('Network Error');
        err.code = 'ERR_NETWORK';
        err.config = config;
        throw err;
      }
      if (mode === 'timeout') {
        const err = new Error('timeout of 15000ms exceeded');
        err.code = 'ECONNABORTED';
        err.config = config;
        throw err;
      }
      if (mode === 'validation') {
        const err = new Error('Request failed');
        err.config = config;
        err.response = {
          status: 422,
          headers: { 'x-request-id': 'err-srv-422' },
          data: {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Reps must be positive',
              details: [{ field: 'reps', issue: 'Invalid' }],
            },
          },
        };
        throw err;
      }
      return { status: 200, statusText: 'OK', headers: {}, config, data: { ok: true } };
    };

    try {
      setAuthReady(true);
      setTokenProvider(async () => {
        throw new Error('Transient Clerk hook error');
      });
      globalThis.window = {
        Clerk: {
          session: {
            getToken: async () => 'fallback-clerk-jwt',
          },
        },
      };

      await apiClient.get('/health');
      assert.equal(observedAuth, 'Bearer fallback-clerk-jwt');

      mode = 'network';
      await assert.rejects(apiClient.get('/workouts'), (err) => {
        assert.equal(err.status, 500);
        assert.equal(err.code, 'SERVICE_UNAVAILABLE');
        assert.match(err.message, /Unable to connect to service/);
        assert.ok(err.requestId);
        return true;
      });

      mode = 'timeout';
      await assert.rejects(apiClient.get('/workouts'), (err) => {
        assert.equal(err.status, 500);
        assert.match(err.message, /timed out/i);
        assert.ok(err.requestId);
        return true;
      });

      mode = 'validation';
      await assert.rejects(apiClient.post('/workouts'), (err) => {
        assert.equal(err.status, 422);
        assert.equal(err.code, 'VALIDATION_ERROR');
        assert.equal(err.message, 'Reps must be positive');
        assert.deepEqual(err.details, [{ field: 'reps', issue: 'Invalid' }]);
        assert.equal(err.requestId, 'err-srv-422');
        return true;
      });
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      setTokenProvider(null);
      setAuthReady(true);
      globalThis.window = originalWindow;
    }
  });

  test('useWorkoutStore persists backups safely across localStorage and ignores falsy workoutIds', async () => {
    const originalStorage = globalThis.localStorage;
    const mockStorage = createMemoryStorage();
    globalThis.localStorage = mockStorage;

    try {
      const { default: useWorkoutStore } = await import('../src/store/useWorkoutStore.js');

      useWorkoutStore.getState().saveBackup('', { workoutTitle: 'Ignored' });
      assert.equal(useWorkoutStore.getState().getBackup(''), null);

      useWorkoutStore.getState().saveBackup('wk-1', {
        workoutTitle: 'Pull Day',
        effortMultiplier: 1.5,
        workoutIntensity: 'HIGH',
        workoutNotes: 'Strict form',
        elapsedSeconds: 1840,
        exercises: [{ exerciseName: 'Pull-up', sets: [] }],
        revision: 3,
      });

      const saved = useWorkoutStore.getState().getBackup('wk-1');
      assert.equal(saved.workoutTitle, 'Pull Day');
      assert.equal(saved.revision, 3);
      assert.ok(typeof saved.timestamp === 'number');

      const rawPersisted = mockStorage.getItem('repreaper-active-workout-store');
      assert.ok(rawPersisted);
      const parsedPersisted = JSON.parse(rawPersisted);
      assert.equal(parsedPersisted.state.backups['wk-1'].workoutTitle, 'Pull Day');
      assert.equal(parsedPersisted.state.saveBackup, undefined);

      useWorkoutStore.getState().clearBackup('wk-1');
      assert.equal(useWorkoutStore.getState().getBackup('wk-1'), null);
    } finally {
      globalThis.localStorage = originalStorage;
    }
  });
});
