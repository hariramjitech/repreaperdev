const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const {
  askReaperCoach,
  analyzeWorkout,
  generateRoutine,
} = require('../controllers/ai.controller');

const router = express.Router();

router.use(requireApiAuth, authenticateAndSyncUser);

router.post('/coach', askReaperCoach);
router.post('/analyze-workout', analyzeWorkout);
router.post('/generate-routine', generateRoutine);

module.exports = router;
