const express = require('express');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');
const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');
const exerciseRoutes = require('./exercise.routes');
const routineRoutes = require('./routine.routes');
const workoutRoutes = require('./workout.routes');
const progressionRoutes = require('./progression.routes');
const questRoutes = require('./quest.routes');
const competitionRoutes = require('./competition.routes');
const leaderboardRoutes = require('./leaderboard.routes');
const socialRoutes = require('./social.routes');
const adminRoutes = require('./admin.routes');
const notificationRoutes = require('./notification.routes');
const aiRoutes = require('./ai.routes');
const nutritionRoutes = require('./nutrition.routes');
const mediaRoutes = require('./media.routes');

const router = express.Router();

// Health Check
router.get('/health', (req, res) => {
  const mongoose = require('mongoose');
  const dbConnected = mongoose.connection.readyState === 1;
  res.set('Cache-Control', 'no-store');
  res.status(dbConnected ? 200 : 503).json({
    service: 'repreaper-api',
    status: dbConnected ? 'ONLINE' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    requestId: req.requestId || null,
    database: {
      status: dbConnected ? 'CONNECTED' : 'DISCONNECTED',
    },
    redis: {
      status: config.REDIS_URL ? 'CONFIGURED' : 'DISABLED',
    },
  });
});

// Mount Domains
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/exercises', exerciseRoutes);
router.use('/routines', routineRoutes);
router.use('/workouts', workoutRoutes);
router.use('/progression', progressionRoutes);
router.use('/quests', questRoutes);
router.use('/competitions', competitionRoutes);
router.use('/leaderboards', leaderboardRoutes);
router.use('/social', socialRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);
router.use('/nutrition', nutritionRoutes);
router.use('/media', mediaRoutes);

if (config.ENABLE_AI_ENDPOINTS) {
  router.use('/ai', aiRoutes);
} else {
  router.use('/ai', (req, res, next) => {
    next(
      new ApiError(
        410,
        'AI Coach and assistant endpoints are deprecated and disabled by configuration.',
        'FEATURE_DEPRECATED'
      )
    );
  });
}

module.exports = router;
