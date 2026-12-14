const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole,
} = require('../middleware/auth.middleware');
const { UserRoles } = require('../constants/roles.constants');
const validate = require('../middleware/validate.middleware');
const {
  createRoutineSchema,
  updateRoutineSchema,
  routineIdParamSchema,
  toggleActiveRoutineSchema,
  addRoutineExerciseSchema,
  removeRoutineExerciseSchema,
  reorderRoutineExercisesSchema,
  saveRoutineFromWorkoutSchema,
  updateRoutineFromWorkoutSchema,
  generateRoutineSchema,
  createAdminRoutineTemplateSchema,
  updateAdminRoutineTemplateSchema,
  adminRoutineTemplateIdParamSchema,
} = require('../validators/routine.validator');
const routineController = require('../controllers/routine.controller');

const router = express.Router();

// All routine endpoints require authentication & synced profile
router.use(requireApiAuth, authenticateAndSyncUser);

// GET /api/v1/routines — List user's routines + templates
router.get('/', routineController.getUserRoutines);

// POST /api/v1/routines — Create custom routine
router.post('/', validate(createRoutineSchema), routineController.createRoutine);

// POST /api/v1/routines/generate — Auto-generate routine from preferences
router.post('/generate', validate(generateRoutineSchema), routineController.generateRoutine);
router.post('/preview', validate(generateRoutineSchema), routineController.previewRoutine);

// POST /api/v1/routines/from-workout/:workoutId — Create new routine from a workout session
router.post(
  '/from-workout/:workoutId',
  validate(saveRoutineFromWorkoutSchema),
  routineController.createRoutineFromWorkout
);

router.get(
  '/admin/templates',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  routineController.listAdminTemplates
);
router.post(
  '/admin/templates',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(createAdminRoutineTemplateSchema),
  routineController.createAdminTemplate
);
router.put(
  '/admin/templates/:id',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(updateAdminRoutineTemplateSchema),
  routineController.updateAdminTemplate
);
router.delete(
  '/admin/templates/:id',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(adminRoutineTemplateIdParamSchema),
  routineController.archiveAdminTemplate
);

// GET /api/v1/routines/:id — Routine detail
router.get('/:id', validate(routineIdParamSchema), routineController.getRoutineById);

// PUT /api/v1/routines/:id — Update routine
router.put(
  '/:id',
  validate(routineIdParamSchema),
  validate(updateRoutineSchema),
  routineController.updateRoutine
);

// PATCH /api/v1/routines/:id/toggle-active — Toggle or set routine active status
router.patch(
  '/:id/toggle-active',
  validate(toggleActiveRoutineSchema),
  routineController.toggleRoutineActive
);

// POST /api/v1/routines/:id/exercises — Add an exercise to a routine day
router.post(
  '/:id/exercises',
  validate(addRoutineExerciseSchema),
  routineController.addExerciseToRoutine
);

// PATCH /api/v1/routines/:id/exercises/reorder — Reorder exercises in a routine day
router.patch(
  '/:id/exercises/reorder',
  validate(reorderRoutineExercisesSchema),
  routineController.reorderRoutineExercises
);

// DELETE /api/v1/routines/:id/exercises/:exerciseId — Remove an exercise from a routine
router.delete(
  '/:id/exercises/:exerciseId',
  validate(removeRoutineExerciseSchema),
  routineController.removeExerciseFromRoutine
);

// PUT /api/v1/routines/:id/from-workout/:workoutId — Update routine from a workout session
router.put(
  '/:id/from-workout/:workoutId',
  validate(updateRoutineFromWorkoutSchema),
  routineController.updateRoutineFromWorkout
);

// DELETE /api/v1/routines/:id — Archive routine
router.delete('/:id', validate(routineIdParamSchema), routineController.deleteRoutine);

module.exports = router;
