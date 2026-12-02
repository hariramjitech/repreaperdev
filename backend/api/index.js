const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const { getRedisClient } = require('../src/config/redis');

module.exports = async function handler(req, res) {
  await connectDatabase();
  getRedisClient();
  return app(req, res);
};
