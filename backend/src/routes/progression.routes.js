const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const progressionController = require('../controllers/progression.controller');

const router = express.Router();

// All progression endpoints require authentication & synced profile
router.use(requireApiAuth, authenticateAndSyncUser);

// GET /api/v1/progression/state — Current XP & Blood progression status
router.get('/state', progressionController.getMyProgression);

// GET /api/v1/progression/history — Athlete's XP statement ledger
router.get('/history', progressionController.getProgressionHistory);

// POST /api/v1/progression/sanctuary-of-rest — Claim recovery XP
router.post('/sanctuary-of-rest', progressionController.claimSanctuaryOfRest);

// GET /api/v1/progression/records — Athlete's personal records (all-time PRs)
router.get('/records', progressionController.getPersonalRecords);

module.exports = router;
