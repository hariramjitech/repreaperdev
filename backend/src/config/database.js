const mongoose = require('mongoose');
const dns = require('dns');
const config = require('./env');

// Configure resilient DNS resolution for MongoDB Atlas SRV lookup on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (dnsErr) {
  console.warn('[Database] Custom DNS server setting skipped:', dnsErr.message);
}

async function connectDatabase() {
  if (!config.MONGODB_URI) {
    throw new Error('MONGODB_URI environment variable is missing.');
  }

  const options = {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 50,
    minPoolSize: 5,
  };

  try {
    mongoose.connection.on('connected', () => {
      console.log('⚡ [Database] MongoDB Atlas connected successfully.');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ [Database] Connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ [Database] Connection disconnected.');
    });

    await mongoose.connect(config.MONGODB_URI, options);
  } catch (error) {
    if (error.message && error.message.includes('querySrv')) {
      console.warn('⚠️ [Database] SRV DNS resolution failed. Retrying with Google/Cloudflare DNS...');
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(config.MONGODB_URI, options);
        return;
      } catch (retryErr) {
        console.error('❌ [Database] Retry with public DNS also failed:', retryErr.message);
        throw retryErr;
      }
    }
    console.error('❌ [Database] Failed to connect to MongoDB Atlas:', error.message);
    throw error;
  }
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  console.log('🔌 [Database] MongoDB disconnected gracefully.');
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
