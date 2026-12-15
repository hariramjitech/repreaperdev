const test = require('node:test');
const assert = require('node:assert/strict');

const config = require('../../src/config/env');
const { logger } = require('../../src/config/logger');

test('app startup warns when ALLOW_VERCEL_PREVIEW_ORIGINS is true in production', async () => {
  const appPath = require.resolve('../../src/app');
  const origNodeEnv = config.NODE_ENV;
  const origAllowPreview = config.ALLOW_VERCEL_PREVIEW_ORIGINS;
  const origWarn = logger.warn;
  const prevCachedApp = require.cache[appPath];

  const warnings = [];
  logger.warn = (meta, msg) => {
    warnings.push({ meta, msg });
  };

  try {
    // 1. Triggers warning on app.js module load when NODE_ENV=production and ALLOW_VERCEL_PREVIEW_ORIGINS=true
    config.NODE_ENV = 'production';
    config.ALLOW_VERCEL_PREVIEW_ORIGINS = true;
    delete require.cache[appPath];
    const prodApp = require('../../src/app');

    assert.equal(warnings.length, 1);
    assert.match(warnings[0].msg, /ALLOW_VERCEL_PREVIEW_ORIGINS/i);
    assert.equal(warnings[0].meta.nodeEnv, 'production');
    assert.equal(warnings[0].meta.allowVercelPreviewOrigins, true);

    // 2. Does not warn when ALLOW_VERCEL_PREVIEW_ORIGINS is false in production
    warnings.length = 0;
    config.ALLOW_VERCEL_PREVIEW_ORIGINS = false;
    assert.equal(prodApp.warnOnProductionPreviewCors(config, logger), false);
    assert.equal(warnings.length, 0);

    // 3. Does not warn in non-production environments even if ALLOW_VERCEL_PREVIEW_ORIGINS is true
    config.NODE_ENV = 'development';
    config.ALLOW_VERCEL_PREVIEW_ORIGINS = true;
    assert.equal(prodApp.warnOnProductionPreviewCors(config, logger), false);
    assert.equal(warnings.length, 0);
  } finally {
    logger.warn = origWarn;
    config.NODE_ENV = origNodeEnv;
    config.ALLOW_VERCEL_PREVIEW_ORIGINS = origAllowPreview;
    if (prevCachedApp) {
      require.cache[appPath] = prevCachedApp;
    } else {
      delete require.cache[appPath];
    }
  }
});
