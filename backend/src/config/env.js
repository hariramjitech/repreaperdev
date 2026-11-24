const dotenv = require('dotenv');
const path = require('path');

// Load .env from backend root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  ADMIN_CLIENT_ORIGIN: process.env.ADMIN_CLIENT_ORIGIN || 'http://localhost:5174',
  MONGODB_URI: process.env.MONGODB_URI || '',
  CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY || '',
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY || '',
  ADMIN_CLERK_PUBLISHABLE_KEY:
    process.env.ADMIN_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '',
  ADMIN_CLERK_SECRET_KEY:
    process.env.ADMIN_CLERK_SECRET_KEY || process.env.CLERK_SECRET_KEY || '',
  ADMIN_CLERK_USER_IDS: (process.env.ADMIN_CLERK_USER_IDS || '')
    .split(',')
    .map((userId) => userId.trim())
    .filter(Boolean),
  SUPER_ADMIN_EMAILS: (process.env.SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  API_PREFIX: '/api/v1',
};

// Validate critical environment variables
const missingVars = [];
if (!config.MONGODB_URI) missingVars.push('MONGODB_URI');
if (!config.CLERK_PUBLISHABLE_KEY) missingVars.push('CLERK_PUBLISHABLE_KEY');
if (!config.CLERK_SECRET_KEY) missingVars.push('CLERK_SECRET_KEY');
if (
  Boolean(config.ADMIN_CLERK_PUBLISHABLE_KEY) !==
  Boolean(config.ADMIN_CLERK_SECRET_KEY)
) {
  console.warn(
    '[Config Warning] ADMIN_CLERK_PUBLISHABLE_KEY and ADMIN_CLERK_SECRET_KEY must both be set.'
  );
}

if (missingVars.length > 0) {
  console.warn(`[Config Warning] Missing environment variables: ${missingVars.join(', ')}`);
}

module.exports = config;
