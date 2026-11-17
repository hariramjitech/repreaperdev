const express = require('express');
const leaderboardController = require('../controllers/leaderboard.controller');

const router = express.Router();

// ───────────── Public Leaderboard Endpoints ─────────────

// GET /api/v1/leaderboards/global — Global all-time XP rankings
router.get('/global', leaderboardController.getGlobalLeaderboard);

// GET /api/v1/leaderboards/weekly — Rolling 7-day XP rankings
router.get('/weekly', leaderboardController.getWeeklyLeaderboard);

// GET /api/v1/leaderboards/blood — Blood Ascendance rankings
router.get('/blood', leaderboardController.getBloodLeaderboard);

// GET /api/v1/leaderboards/competition/:id — Competition specific leaderboard
router.get('/competition/:id', leaderboardController.getCompetitionLeaderboard);

module.exports = router;
