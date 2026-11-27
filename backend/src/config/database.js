const mongoose = require('mongoose');
const dns = require('dns');
const config = require('./env');

const PUBLIC_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];
const CONNECTION_OPTIONS = {
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
  maxPoolSize: 50,
  minPoolSize: 5,
};

let listenersRegistered = false;

/**
 * Apply public DNS servers to improve MongoDB Atlas SRV lookup reliability on Windows.
 * @returns {boolean} True if DNS servers were updated successfully.
 */
function configurePublicDns() {
  try {
    dns.setServers(PUBLIC_DNS_SERVERS);
    return true;
  } catch (dnsErr) {
    console.warn('[Database] Could not set custom DNS servers:', dnsErr.message);
    return false;
  }
}

/**
 * Return a safe, credential-free label for logging the target MongoDB host and database.
 * @param {string} uri
 * @returns {string}
 */
function formatDatabaseTarget(uri) {
  try {
    const parsed = new URL(uri);
    const dbName = parsed.pathname.replace(/^\//, '') || 'default';
    return `${parsed.host}/${dbName}`;
  } catch {
    return 'configured MongoDB cluster';
  }
}

/**
 * Register Mongoose connection lifecycle listeners once.
 */
function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log('⚡ [Database] Connected to MongoDB.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('🔄 [Database] Reconnected to MongoDB.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('❌ [Database] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ [Database] Disconnected from MongoDB.');
  });
}

/**
 * Build a developer-friendly error with actionable troubleshooting hints.
 * @param {Error} error
 * @returns {Error}
 */
function createFriendlyConnectionError(error) {
  const message = error?.message || 'Unknown database connection error';
  let hint = 'Verify your MONGODB_URI in backend/.env and ensure your MongoDB cluster is running.';

  if (/querySrv|ENOTFOUND|EREFUSED|ETIMEOUT/i.test(message)) {
    hint =
      'DNS SRV lookup failed. Check your internet/VPN/firewall settings, or use a standard mongodb:// connection string from Atlas if SRV DNS is blocked.';
  } else if (/auth|authentication failed|bad auth/i.test(message)) {
    hint =
      'Authentication failed. Double-check the database username/password in MONGODB_URI (and URL-encode special characters like @, :, / in the password).';
  } else if (/ServerSelectionError|ECONNREFUSED|timed out|whitelist|IP/i.test(message)) {
    hint =
      'Could not reach the MongoDB server. Make sure your current IP is allowed in MongoDB Atlas Network Access and that the cluster is not paused.';
  }

  const friendlyError = new Error(`${message}\n   💡 Hint: ${hint}`);
  friendlyError.cause = error;
  return friendlyError;
}

/**
 * Connect to MongoDB using the configured MONGODB_URI, with automatic public-DNS fallback for SRV lookups.
 * @returns {Promise<void>}
 */
async function connectDatabase() {
  if (!config.MONGODB_URI) {
    throw new Error(
      'MONGODB_URI is missing. Add it to backend/.env (e.g. MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/repreaper).'
    );
  }

  configurePublicDns();
  registerConnectionListeners();

  const target = formatDatabaseTarget(config.MONGODB_URI);
  console.log(`⏳ [Database] Connecting to ${target}...`);

  try {
    await mongoose.connect(config.MONGODB_URI, CONNECTION_OPTIONS);
  } catch (error) {
    const isSrvLookupError = Boolean(error?.message && error.message.includes('querySrv'));
    if (isSrvLookupError) {
      console.warn('⚠️ [Database] SRV DNS lookup failed. Retrying with public DNS (8.8.8.8, 1.1.1.1)...');
      configurePublicDns();
      try {
        await mongoose.connect(config.MONGODB_URI, CONNECTION_OPTIONS);
        return;
      } catch (retryErr) {
        throw createFriendlyConnectionError(retryErr);
      }
    }

    throw createFriendlyConnectionError(error);
  }
}

/**
 * Gracefully close the active MongoDB connection if one is open.
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  await mongoose.disconnect();
  console.log('🔌 [Database] MongoDB disconnected gracefully.');
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
