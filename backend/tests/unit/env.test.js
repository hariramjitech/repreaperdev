const test = require('node:test');
const assert = require('node:assert/strict');

const configPath = require.resolve('../../src/config/env');

test('Gemini API key is read only from the environment', () => {
  const originalApiKey = process.env.GEMINI_API_KEY;

  try {
    process.env.GEMINI_API_KEY = '';
    delete require.cache[configPath];
    assert.equal(require(configPath).GEMINI_API_KEY, '');

    process.env.GEMINI_API_KEY = 'test-gemini-api-key';
    delete require.cache[configPath];
    assert.equal(require(configPath).GEMINI_API_KEY, 'test-gemini-api-key');
  } finally {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
    delete require.cache[configPath];
  }
});
