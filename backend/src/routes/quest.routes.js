const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const questController = require('../controllers/quest.controller');

const router = express.Router();

// All quest endpoints require authentication & synced profile
router.use(requireApiAuth, authenticateAndSyncUser);

// GET /api/v1/quests/daily — Today's deterministic 3 quests
router.get('/daily', questController.getDailyQuests);

// POST /api/v1/quests/:id/claim — Claim reward
router.post('/:id/claim', questController.claimQuest);

module.exports = router;
