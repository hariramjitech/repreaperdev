const dotenv = require('dotenv');
const path = require('path');

const explicitNodeEnv = process.env.NODE_ENV;
const isNodeTestRunner =
  Boolean(process.env.NODE_TEST_CONTEXT) ||
  process.execArgv.some((arg) => arg === '--test' || arg.startsWith('--test-'));

// Load .env from backend root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

if (!explicitNodeEnv && isNodeTestRunner) {
  process.env.NODE_ENV = 'test';
}

const nodeEnv = explicitNodeEnv || (isNodeTestRunner ? 'test' : process.env.NODE_ENV || 'development');
const isDev = nodeEnv === 'development';

function parseCsvList(value, transform = (item) => item) {
  return (value || '')
    .split(',')
    .map((item) => transform(item.trim()))
    .filter(Boolean);
}

function parseIntWithDefault(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeOrigin(value) {
  return typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
}

const defaultClientOrigin = isDev ? 'http://localhost:5173' : '';
const defaultAdminOrigin = isDev ? 'http://localhost:5174' : '';

const clientOrigin = normalizeOrigin(process.env.CLIENT_ORIGIN ?? defaultClientOrigin);
const adminClientOrigin = normalizeOrigin(process.env.ADMIN_CLIENT_ORIGIN ?? defaultAdminOrigin);

const configuredCorsOrigins = parseCsvList(process.env.CORS_ORIGINS, normalizeOrigin);
const corsOrigins = [
  ...new Set([
    ...configuredCorsOrigins,
    ...(clientOrigin ? [clientOrigin] : []),
    ...(adminClientOrigin ? [adminClientOrigin] : []),
  ]),
];

const defaultGeminiModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
const fallbackModels = parseCsvList(process.env.GEMINI_FALLBACK_MODELS);
const DEFAULT_GEMINI_FALLBACK_CHAIN = [
  'gemini-2.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-flash-latest',
  'gemini-2.0-flash',
];

function collectGeminiApiKeys() {
  const numberedKeyEntries = Object.keys(process.env)
    .filter((k) => /^GEMINI_API_KEY_\d+$/.test(k))
    .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()))
    .map((k) => String(process.env[k] || '').trim())
    .filter(Boolean);

  const listKeys = String(process.env.GEMINI_API_KEYS || '')
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(Boolean);

  const primaryKey = String(process.env.GEMINI_API_KEY || '').trim();
  return [...new Set([...(primaryKey ? [primaryKey] : []), ...listKeys, ...numberedKeyEntries])];
}

const geminiApiKeys = collectGeminiApiKeys();

const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_URL);

const config = {
  PORT: parseIntWithDefault(process.env.PORT, 5000),
  NODE_ENV: nodeEnv,
  LOG_LEVEL: process.env.LOG_LEVEL || (nodeEnv === 'test' ? 'silent' : 'info'),
  TRUST_PROXY:
    process.env.TRUST_PROXY === 'true'
      ? 1
      : process.env.TRUST_PROXY === 'false'
        ? false
        : nodeEnv === 'production' || isVercel
          ? 1
          : false,

  CLIENT_ORIGIN: clientOrigin,
  ADMIN_CLIENT_ORIGIN: adminClientOrigin,
  CORS_ORIGINS: corsOrigins,

  MONGODB_URI: process.env.MONGODB_URI || '',
  DB_USE_PUBLIC_DNS: process.env.DB_USE_PUBLIC_DNS === 'true',
  DB_PUBLIC_DNS_SERVERS: parseCsvList(process.env.DB_PUBLIC_DNS_SERVERS || '8.8.8.8,1.1.1.1'),
  DB_MAX_POOL_SIZE: parseIntWithDefault(process.env.DB_MAX_POOL_SIZE, 50),
  DB_MIN_POOL_SIZE: parseIntWithDefault(process.env.DB_MIN_POOL_SIZE, 5),
  DB_SERVER_SELECTION_TIMEOUT_MS: parseIntWithDefault(process.env.DB_SERVER_SELECTION_TIMEOUT_MS, 10000),
  DB_SOCKET_TIMEOUT_MS: parseIntWithDefault(process.env.DB_SOCKET_TIMEOUT_MS, 45000),

  REDIS_URL: process.env.REDIS_URL || '',
  ENABLE_EMBEDDED_WORKERS: process.env.ENABLE_EMBEDDED_WORKERS !== 'false',
  CACHE_TTL_CATALOG_SECONDS: parseIntWithDefault(process.env.CACHE_TTL_CATALOG_SECONDS, 300),
  CACHE_TTL_LEADERBOARD_SECONDS: parseIntWithDefault(process.env.CACHE_TTL_LEADERBOARD_SECONDS, 60),

  RATE_LIMIT_AUTH_MAX: parseIntWithDefault(process.env.RATE_LIMIT_AUTH_MAX, isDev ? 60 : 30),
  RATE_LIMIT_WORKOUT_MAX: parseIntWithDefault(process.env.RATE_LIMIT_WORKOUT_MAX, 300),
  RATE_LIMIT_PUBLIC_MAX: parseIntWithDefault(process.env.RATE_LIMIT_PUBLIC_MAX, 120),
  RATE_LIMIT_GLOBAL_MAX: parseIntWithDefault(process.env.RATE_LIMIT_GLOBAL_MAX, 600),

  CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY || '',
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY || '',
  CLERK_WEBHOOK_SIGNING_SECRET:
    process.env.CLERK_WEBHOOK_SIGNING_SECRET || process.env.CLERK_WEBHOOK_SECRET || '',
  ADMIN_CLERK_WEBHOOK_SIGNING_SECRET:
    process.env.ADMIN_CLERK_WEBHOOK_SIGNING_SECRET || '',
  CLERK_INVITATION_REDIRECT_URL: process.env.CLERK_INVITATION_REDIRECT_URL || '',
  ALLOW_VERCEL_PREVIEW_ORIGINS: process.env.ALLOW_VERCEL_PREVIEW_ORIGINS === 'true',
  ADMIN_CLERK_PUBLISHABLE_KEY:
    process.env.ADMIN_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '',
  ADMIN_CLERK_SECRET_KEY:
    process.env.ADMIN_CLERK_SECRET_KEY || process.env.CLERK_SECRET_KEY || '',
  ADMIN_CLERK_USER_IDS: parseCsvList(process.env.ADMIN_CLERK_USER_IDS),
  SUPER_ADMIN_EMAILS: parseCsvList(process.env.SUPER_ADMIN_EMAILS, (e) => e.toLowerCase()),

  GEMINI_API_KEY: geminiApiKeys[0] || '',
  GEMINI_API_KEYS: geminiApiKeys,
  GEMINI_API_BASE_URL:
    process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/models',
  GEMINI_MODEL: defaultGeminiModel,
  GEMINI_FALLBACK_MODELS:
    fallbackModels.length > 0
      ? fallbackModels
      : [...new Set([defaultGeminiModel, ...DEFAULT_GEMINI_FALLBACK_CHAIN])],
  GEMINI_TIMEOUT_MS: parseIntWithDefault(process.env.GEMINI_TIMEOUT_MS, 5000),
  ENABLE_AI_ENDPOINTS: process.env.ENABLE_AI_ENDPOINTS === 'true',

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  CLOUDINARY_URL: process.env.CLOUDINARY_URL || '',

  API_PREFIX: '/api/v1',
};

// Validate critical environment variables
const missingVars = [];
if (!config.MONGODB_URI) missingVars.push('MONGODB_URI');
if (!config.CLERK_PUBLISHABLE_KEY) missingVars.push('CLERK_PUBLISHABLE_KEY');
if (!config.CLERK_SECRET_KEY) missingVars.push('CLERK_SECRET_KEY');
if (Boolean(config.ADMIN_CLERK_PUBLISHABLE_KEY) !== Boolean(config.ADMIN_CLERK_SECRET_KEY)) {
  console.warn(
    '[Config Warning] ADMIN_CLERK_PUBLISHABLE_KEY and ADMIN_CLERK_SECRET_KEY must both be set.'
  );
}

if (missingVars.length > 0 && nodeEnv !== 'test') {
  console.warn(`[Config Warning] Missing environment variables: ${missingVars.join(', ')}`);
}

/**
 * Throws if critical production environment variables are missing.
 */
function assertProductionEnv() {
  if (config.NODE_ENV === 'production' && missingVars.length > 0) {
    throw new Error(`Missing required production environment variables: ${missingVars.join(', ')}`);
  }
}

config.assertProductionEnv = assertProductionEnv;

module.exports = config;
