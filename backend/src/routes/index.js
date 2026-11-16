const express = require('express');
const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');

const router = express.Router();

// Health Check
router.get('/health', (req, res) => {
  const mongoose = require('mongoose');
  res.json({
    status: 'ONLINE',
    uptime: Math.floor(process.uptime()),
    database: {
      status: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
    },
  });
});

// Mount Domains
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);

module.exports = router;
