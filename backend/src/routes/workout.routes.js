const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  startWorkoutSchema,
  syncSetsSchema,
  completeWorkoutSchema,
  updateWorkoutSchema,
  workoutIdParamSchema,
} = require('../validators/workout.validator');
const workoutController = require('../controllers/workout.controller');
const { workoutSyncLimiter } = require('../middleware/rateLimit.middleware');

const router = express.Router();

// All workout endpoints require authentication & synced profile
router.use(requireApiAuth, authenticateAndSyncUser, workoutSyncLimiter);

// GET /api/v1/workouts/active — Current active in-progress workout
router.get('/active', workoutController.getActiveWorkout);

// GET /api/v1/workouts/analytics/progressive-overload — Athlete Progressive Overload telemetry
router.get('/analytics/progressive-overload', workoutController.getProgressiveOverload);

// POST /api/v1/workouts — Start new workout
router.post('/', validate(startWorkoutSchema), workoutController.startWorkout);

// GET /api/v1/workouts — Workout history list
router.get('/', workoutController.getWorkoutHistory);

// GET /api/v1/workouts/:id — Workout detail
router.get('/:id', validate(workoutIdParamSchema), workoutController.getWorkoutById);

router.post('/:id/pause', validate(workoutIdParamSchema), workoutController.pauseWorkout);
router.post('/:id/resume', validate(workoutIdParamSchema), workoutController.resumeWorkout);

// PATCH /api/v1/workouts/:id/sets — Autosave/sync logged sets
router.patch(
  '/:id/sets',
  validate(workoutIdParamSchema),
  validate(syncSetsSchema),
  workoutController.syncSets
);

// POST /api/v1/workouts/:id/complete — Finalize workout session
router.post(
  '/:id/complete',
  validate(workoutIdParamSchema),
  validate(completeWorkoutSchema),
  workoutController.completeWorkout
);

// POST /api/v1/workouts/:id/discard — Discard in-progress workout
router.post(
  '/:id/discard',
  validate(workoutIdParamSchema),
  workoutController.discardWorkout
);

// PUT /api/v1/workouts/:id — Update workout session
router.put(
  '/:id',
  validate(workoutIdParamSchema),
  validate(updateWorkoutSchema),
  workoutController.updateWorkout
);

// DELETE /api/v1/workouts/:id — Permanently delete workout session & revert XP/PRs
router.delete(
  '/:id',
  validate(workoutIdParamSchema),
  workoutController.deleteWorkout
);

module.exports = router;
