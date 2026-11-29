const express = require('express');
const leaderboardController = require('../controllers/leaderboard.controller');
const { publicSearchLimiter } = require('../middleware/rateLimit.middleware');
const validate = require('../middleware/validate.middleware');
const { competitionIdParamSchema } = require('../validators/competition.validator');

const router = express.Router();
router.use(publicSearchLimiter);

// ───────────── Public Leaderboard Endpoints ─────────────

// GET /api/v1/leaderboards/global — Global all-time XP rankings
router.get('/global', leaderboardController.getGlobalLeaderboard);

// GET /api/v1/leaderboards/weekly — Rolling 7-day XP rankings
router.get('/weekly', leaderboardController.getWeeklyLeaderboard);

// GET /api/v1/leaderboards/blood — Blood Ascendance rankings
router.get('/blood', leaderboardController.getBloodLeaderboard);

// GET /api/v1/leaderboards/competition/:id — Competition specific leaderboard
router.get('/competition/:id', validate(competitionIdParamSchema), leaderboardController.getCompetitionLeaderboard);

module.exports = router;
