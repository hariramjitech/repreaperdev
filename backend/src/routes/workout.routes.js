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
  workoutIdParamSchema,
} = require('../validators/workout.validator');
const workoutController = require('../controllers/workout.controller');

const router = express.Router();

// All workout endpoints require authentication & synced profile
router.use(requireApiAuth, authenticateAndSyncUser);

// GET /api/v1/workouts/active — Current active in-progress workout
router.get('/active', workoutController.getActiveWorkout);

// POST /api/v1/workouts — Start new workout
router.post('/', validate(startWorkoutSchema), workoutController.startWorkout);

// GET /api/v1/workouts — Workout history list
router.get('/', workoutController.getWorkoutHistory);

// GET /api/v1/workouts/:id — Workout detail
router.get('/:id', validate(workoutIdParamSchema), workoutController.getWorkoutById);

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

module.exports = router;
