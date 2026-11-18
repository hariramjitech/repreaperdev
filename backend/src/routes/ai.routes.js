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
const { generateAiRoutineSchema } = require('../validators/ai.validator');

const router = express.Router();

router.use(requireApiAuth, authenticateAndSyncUser);

router.post('/coach', askReaperCoach);
router.post('/analyze-workout', analyzeWorkout);
router.post('/generate-routine', validate(generateAiRoutineSchema), generateRoutine);

module.exports = router;
