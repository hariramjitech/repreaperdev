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
const validate = require('../middleware/validate.middleware');
const { publicSearchLimiter } = require('../middleware/rateLimit.middleware');
const { generateAiRoutineSchema, coachSchema, analyzeWorkoutSchema } = require('../validators/ai.validator');

const router = express.Router();

router.use(requireApiAuth, authenticateAndSyncUser, publicSearchLimiter);

router.post('/coach', validate(coachSchema), askReaperCoach);
router.post('/analyze-workout', validate(analyzeWorkoutSchema), analyzeWorkout);
router.post('/generate-routine', validate(generateAiRoutineSchema), generateRoutine);

module.exports = router;
