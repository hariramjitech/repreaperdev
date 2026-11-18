const express = require('express');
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
router.use('/ai', aiRoutes);
router.use('/nutrition', nutritionRoutes);

module.exports = router;
