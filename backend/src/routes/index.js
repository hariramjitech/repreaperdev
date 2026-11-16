const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const publicRoutes = require('./public.routes');
const ApiResponse = require('../utils/ApiResponse');

const router = express.Router();

// System Health Check
router.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: 'DISCONNECTED',
    1: 'CONNECTED',
    2: 'CONNECTING',
    3: 'DISCONNECTING',
  };

  const healthData = {
    status: 'ONLINE',
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      status: dbStatusMap[dbState] || 'UNKNOWN',
      connected: dbState === 1,
    },
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  };

  return ApiResponse.success(res, healthData, 'RepReaper API is healthy');
});

// Mount Domains
router.use('/public', publicRoutes);
router.use('/auth', authRoutes);

module.exports = router;
