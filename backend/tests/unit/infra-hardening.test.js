const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');
const express = require('express');

const config = require('../../src/config/env');
const { getClientIp } = require('../../src/utils/requestIp');
const cache = require('../../src/utils/cache');
const { requestContextMiddleware } = require('../../src/config/logger');
const rateLimiters = require('../../src/middleware/rateLimit.middleware');
const routes = require('../../src/routes');
const errorHandler = require('../../src/middleware/error.middleware');
const notFoundHandler = require('../../src/middleware/not-found.middleware');
const ApiError = require('../../src/utils/ApiError');
const ApiResponse = require('../../src/utils/ApiResponse');
const {
  handleWorkoutJob,
  enqueueWorkoutPostProcess,
  closeWorkoutQueue,
} = require('../../src/queues/workoutQueue');

function invokeExpressApp(app, { method = 'GET', url, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const req = new PassThrough();
    const normalizedHeaders = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    const payload = body ? JSON.stringify(body) : null;
    if (payload && !normalizedHeaders['content-type']) {
      normalizedHeaders['content-type'] = 'application/json';
      normalizedHeaders['content-length'] = String(Buffer.byteLength(payload));
    }

    const socket = new PassThrough();
    socket.remoteAddress = '203.0.113.10';
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = normalizedHeaders;
    req.socket = socket;
    req.connection = socket;
    req.get = (name) => req.headers[String(name).toLowerCase()];

    const res = new EventEmitter();
    const chunks = [];
    const responseHeaders = {};
    res.statusCode = 200;
    res.locals = {};
    res.headersSent = false;
    res.writableEnded = false;
    res.setHeader = (k, v) => {
      responseHeaders[String(k).toLowerCase()] = v;
    };
    res.getHeader = (k) => responseHeaders[String(k).toLowerCase()];
    res.getHeaders = () => ({ ...responseHeaders });
    res.hasHeader = (k) => Object.prototype.hasOwnProperty.call(responseHeaders, String(k).toLowerCase());
    res.removeHeader = (k) => {
      delete responseHeaders[String(k).toLowerCase()];
    };
    res.writeHead = (code, hdrs = {}) => {
      res.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        res.setHeader(k, v);
      }
      return res;
    };
    res.write = (chunk) => {
      if (chunk !== undefined && chunk !== null) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      return true;
    };
    res.end = (chunk) => {
      if (chunk !== undefined && chunk !== null) {
        res.write(chunk);
      }
      res.headersSent = true;
      res.writableEnded = true;
      res.emit('finish');
      const rawBody = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, headers: responseHeaders, body: json, rawBody });
      return res;
    };

    if (payload) {
      req.end(payload);
    } else {
      req.end();
    }

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

describe('Backend Infrastructure & Security Hardening', () => {
  test('env defaults disable deprecated AI endpoints and use valid Gemini 2.5 models', () => {
    assert.equal(config.ENABLE_AI_ENDPOINTS, false);
    assert.ok(!config.GEMINI_MODEL.includes('3.1'), 'GEMINI_MODEL must not point to invalid 3.1 IDs');
    assert.ok(Array.isArray(config.GEMINI_FALLBACK_MODELS) && config.GEMINI_FALLBACK_MODELS.length >= 1);
    assert.ok(config.GEMINI_FALLBACK_MODELS.every((m) => !m.includes('3.1') && !m.includes('3.5') && !m.includes('3.8')));
    assert.equal(typeof config.DB_USE_PUBLIC_DNS, 'boolean');
    assert.equal(typeof rateLimiters.workoutSyncLimiter, 'function');
  });

  test('getClientIp resolves real forwarded/socket IP without fabricating 127.0.0.1', () => {
    assert.equal(
      getClientIp({ headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }, ip: '::ffff:10.0.0.1' }),
      '203.0.113.9'
    );
    assert.equal(getClientIp({ ip: '::ffff:198.51.100.7' }), '198.51.100.7');
    assert.equal(getClientIp({ socket: { remoteAddress: '::1' } }), '::1');
    assert.equal(getClientIp({ headers: {}, socket: {} }), null);
    assert.equal(getClientIp(null), null);
  });

  test('cache bypasses in test mode and uses bounded in-memory fallback when non-test & Redis offline', async () => {
    const originalNodeEnv = config.NODE_ENV;
    cache.clearLocalCache();

    try {
      config.NODE_ENV = 'test';
      await cache.setJson('catalog:test-1', { ok: true }, 60);
      assert.equal(await cache.getJson('catalog:test-1'), null);

      config.NODE_ENV = 'development';
      await cache.setJson('catalog:test-2', { count: 42 }, 60);
      assert.deepEqual(await cache.getJson('catalog:test-2'), { count: 42 });

      await cache.delByPrefix('catalog:');
      assert.equal(await cache.getJson('catalog:test-2'), null);
    } finally {
      cache.clearLocalCache();
      config.NODE_ENV = originalNodeEnv;
    }
  });

  test('routes attach X-Request-Id and return 410 FEATURE_DEPRECATED for /api/v1/ai when disabled', async () => {
    const testApp = express();
    testApp.use(requestContextMiddleware);
    testApp.use(express.json());
    testApp.use('/api/v1', routes);
    testApp.use(notFoundHandler);
    testApp.use(errorHandler);

    const healthRes = await invokeExpressApp(testApp, {
      method: 'GET',
      url: '/api/v1/health',
      headers: { 'X-Request-Id': 'req-test-corr-123' },
    });
    assert.equal(healthRes.status, 503);
    assert.equal(healthRes.headers['x-request-id'], 'req-test-corr-123');
    assert.equal(healthRes.body.status, 'DEGRADED');
    assert.equal(healthRes.body.database.status, 'DISCONNECTED');
    assert.equal(healthRes.body.requestId, 'req-test-corr-123');

    const aiRes = await invokeExpressApp(testApp, {
      method: 'POST',
      url: '/api/v1/ai/coach',
      body: { message: 'hi' },
    });
    assert.equal(aiRes.status, 410);
    assert.equal(aiRes.body.success, false);
    assert.equal(aiRes.body.error.code, 'FEATURE_DEPRECATED');
    assert.ok(aiRes.body.meta.requestId);
  });

  test('env defaults NODE_ENV to test under node test runner when not explicitly overridden', () => {
    const configPath = require.resolve('../../src/config/env');
    const originalNodeEnv = process.env.NODE_ENV;

    try {
      delete process.env.NODE_ENV;
      delete require.cache[configPath];
      const reloaded = require(configPath);
      assert.equal(reloaded.NODE_ENV, 'test');

      process.env.NODE_ENV = 'production';
      delete require.cache[configPath];
      const prodReloaded = require(configPath);
      assert.equal(prodReloaded.NODE_ENV, 'production');
    } finally {
      if (originalNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnv;
      }
      delete require.cache[configPath];
      require(configPath);
    }
  });

  test('cache guards undefined values, empty prefixes, and enforces 500-entry LRU capacity', async () => {
    const originalNodeEnv = config.NODE_ENV;
    cache.clearLocalCache();

    try {
      config.NODE_ENV = 'development';
      await cache.setJson('ignored:undef', undefined, 60);
      await cache.setJson('', { ok: true }, 60);
      await cache.setJson('ignored:ttl', { ok: true }, 0);
      await cache.delByPrefix('');
      await cache.delByPrefix(null);

      assert.equal(await cache.getJson('ignored:undef'), null);
      assert.equal(await cache.getJson('ignored:ttl'), null);

      for (let i = 0; i < 500; i += 1) {
        await cache.setJson(`cap:key-${i}`, { i }, 60);
      }
      // Refresh key-0 so key-1 becomes the oldest candidate for eviction when inserting key-500
      await cache.setJson('cap:key-0', { i: 'refreshed' }, 60);
      await cache.setJson('cap:key-500', { i: 500 }, 60);

      assert.deepEqual(await cache.getJson('cap:key-0'), { i: 'refreshed' });
      assert.equal(await cache.getJson('cap:key-1'), null);
      assert.deepEqual(await cache.getJson('cap:key-500'), { i: 500 });
    } finally {
      cache.clearLocalCache();
      config.NODE_ENV = originalNodeEnv;
    }
  });

  test('workoutQueue falls back safely to in-process mode when Redis/BullMQ is inactive', async () => {
    const fallbackResult = await enqueueWorkoutPostProcess('WORKOUT_COMPLETED_POSTPROCESS', {
      workoutId: null,
      userId: 'user-1',
    });
    assert.deepEqual(fallbackResult, { queued: false, driver: 'in-process' });

    await assert.doesNotReject(() => handleWorkoutJob({ workoutId: null, userId: 'user-1' }));
    await assert.doesNotReject(() => closeWorkoutQueue());
  });

  test('errorHandler normalizes validation, duplicate, cast, auth, status, and production 500 masking', () => {
    const originalNodeEnv = config.NODE_ENV;
    const makeRes = () => {
      const state = { statusCode: null, payload: null, req: { requestId: 'req-err-1' } };
      return {
        state,
        status(code) {
          state.statusCode = code;
          return this;
        },
        json(body) {
          state.payload = body;
          return body;
        },
      };
    };

    try {
      const req = { requestId: 'req-err-1', originalUrl: '/api/v1/test', method: 'POST' };

      const valRes = makeRes();
      errorHandler(
        {
          name: 'ValidationError',
          errors: { title: { path: 'title', message: 'Required' } },
        },
        req,
        valRes,
        () => {}
      );
      assert.equal(valRes.state.statusCode, 400);
      assert.equal(valRes.state.payload.error.code, 'VALIDATION_ERROR');
      assert.deepEqual(valRes.state.payload.error.details, [{ field: 'title', issue: 'Required' }]);
      assert.equal(valRes.state.payload.meta.requestId, 'req-err-1');

      const dupRes = makeRes();
      errorHandler({ code: 11000, keyPattern: { email: 1 } }, req, dupRes, () => {});
      assert.equal(dupRes.state.statusCode, 409);
      assert.equal(dupRes.state.payload.error.code, 'DUPLICATE_KEY');

      const castRes = makeRes();
      errorHandler({ name: 'CastError', path: 'workoutId' }, req, castRes, () => {});
      assert.equal(castRes.state.statusCode, 400);
      assert.equal(castRes.state.payload.error.code, 'INVALID_IDENTIFIER');

      const clerkRes = makeRes();
      errorHandler({ clerkError: true, message: 'Token expired' }, req, clerkRes, () => {});
      assert.equal(clerkRes.state.statusCode, 401);
      assert.equal(clerkRes.state.payload.error.code, 'UNAUTHORIZED');

      const syntaxRes = makeRes();
      errorHandler({ status: 400, message: 'Unexpected token in JSON' }, req, syntaxRes, () => {});
      assert.equal(syntaxRes.state.statusCode, 400);

      config.NODE_ENV = 'production';
      const maskedRes = makeRes();
      errorHandler(new Error('mongodb://internal-secret-host'), req, maskedRes, () => {});
      assert.equal(maskedRes.state.statusCode, 500);
      assert.equal(maskedRes.state.payload.error.message, 'An unexpected server error occurred.');

      const apiErrRes = makeRes();
      errorHandler(ApiError.serviceUnavailable('Queue degraded'), req, apiErrRes, () => {});
      assert.equal(apiErrRes.state.statusCode, 503);
      assert.equal(apiErrRes.state.payload.error.message, 'Queue degraded');

      const nullErrRes = makeRes();
      errorHandler(null, req, nullErrRes, () => {});
      assert.equal(nullErrRes.state.statusCode, 500);
    } finally {
      config.NODE_ENV = originalNodeEnv;
    }
  });

  test('ApiResponse attaches req.requestId to meta for success and created envelopes', () => {
    let statusOut = null;
    let bodyOut = null;
    const mockRes = {
      req: { requestId: 'req-resp-99' },
      status(code) {
        statusOut = code;
        return this;
      },
      json(body) {
        bodyOut = body;
        return body;
      },
    };

    ApiResponse.success(mockRes, { ok: true }, 'Done', 200, { page: 2 });
    assert.equal(statusOut, 200);
    assert.equal(bodyOut.meta.requestId, 'req-resp-99');
    assert.equal(bodyOut.meta.page, 2);

    ApiResponse.created(mockRes, { id: 'abc' });
    assert.equal(statusOut, 201);
    assert.equal(bodyOut.meta.requestId, 'req-resp-99');
  });

  test('env normalizes trailing slashes from CORS origins for separate deployments', () => {
    const configPath = require.resolve('../../src/config/env');
    const origClient = process.env.CLIENT_ORIGIN;
    const origAdmin = process.env.ADMIN_CLIENT_ORIGIN;
    const origCors = process.env.CORS_ORIGINS;

    try {
      process.env.CLIENT_ORIGIN = 'https://app.example.com/';
      process.env.ADMIN_CLIENT_ORIGIN = 'https://admin.example.com///';
      process.env.CORS_ORIGINS = 'https://extra.example.com/ , https://extra.example.com';
      delete require.cache[configPath];
      const reloaded = require(configPath);
      assert.equal(reloaded.CLIENT_ORIGIN, 'https://app.example.com');
      assert.equal(reloaded.ADMIN_CLIENT_ORIGIN, 'https://admin.example.com');
      assert.deepEqual(reloaded.CORS_ORIGINS, [
        'https://extra.example.com',
        'https://app.example.com',
        'https://admin.example.com',
      ]);
    } finally {
      if (origClient === undefined) delete process.env.CLIENT_ORIGIN;
      else process.env.CLIENT_ORIGIN = origClient;
      if (origAdmin === undefined) delete process.env.ADMIN_CLIENT_ORIGIN;
      else process.env.ADMIN_CLIENT_ORIGIN = origAdmin;
      if (origCors === undefined) delete process.env.CORS_ORIGINS;
      else process.env.CORS_ORIGINS = origCors;
      delete require.cache[configPath];
    }
  });

  test('serverless handler degrades gracefully when database connection fails', async () => {
    const dbModule = require('../../src/config/database');
    const handlerPath = require.resolve('../../api/index');
    const origConnect = dbModule.connectDatabase;
    dbModule.connectDatabase = async () => {
      throw new Error('MongoDB unreachable');
    };
    delete require.cache[handlerPath];
    const handler = require('../../api/index');

    const runHandler = (url) =>
      new Promise((resolve) => {
        const { PassThrough } = require('stream');
        const req = new PassThrough();
        req.method = 'GET';
        req.url = url;
        req.originalUrl = url;
        req.headers = { host: 'localhost:5000' };
        req.connection = { remoteAddress: '127.0.0.1' };
        req.socket = req.connection;

        const headers = {};
        const chunks = [];
        const res = {
          statusCode: 200,
          setHeader(k, v) {
            headers[k.toLowerCase()] = v;
          },
          getHeader(k) {
            return headers[k.toLowerCase()];
          },
          removeHeader(k) {
            delete headers[k.toLowerCase()];
          },
          writeHead(code, hdrs = {}) {
            this.statusCode = code;
            for (const [k, v] of Object.entries(hdrs)) {
              headers[k.toLowerCase()] = v;
            }
          },
          write(chunk) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
            return true;
          },
          end(chunk) {
            if (chunk) this.write(chunk);
            const raw = Buffer.concat(chunks).toString('utf8');
            let body = raw;
            try {
              body = JSON.parse(raw);
            } catch {}
            resolve({ status: this.statusCode, headers, body });
          },
        };
        handler(req, res);
        req.end();
      });

    try {
      const healthRes = await runHandler('/api/v1/health');
      assert.equal(healthRes.status, 503);
      assert.equal(healthRes.body.status, 'DEGRADED');
      assert.equal(healthRes.body.service, 'repreaper-api');

      const apiRes = await runHandler('/api/v1/exercises');
      assert.equal(apiRes.status, 503);
      assert.equal(apiRes.body.success, false);
      assert.equal(apiRes.body.error.code, 'SERVICE_UNAVAILABLE');
    } finally {
      dbModule.connectDatabase = origConnect;
      delete require.cache[handlerPath];
    }
  });
});
