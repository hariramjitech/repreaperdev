const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { UserRoles } = require('../constants/roles.constants');
const {
  createExerciseSchema,
  updateExerciseSchema,
  queryExercisesSchema,
  exerciseIdParamSchema,
  createSubstitutionSchema,
  smartSearchExercisesSchema,
  discoverExerciseSchema,
  bulkImportExercisesSchema,
  submitExerciseRequestSchema,
} = require('../validators/exercise.validator');
const exerciseController = require('../controllers/exercise.controller');
const { publicSearchLimiter } = require('../middleware/rateLimit.middleware');

const setPublicCache = (maxAge = 60, sMaxAge = 300, swr = 600) => (_req, res, next) => {
  res.set('Cache-Control', `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`);
  next();
};

const router = express.Router();

// ───────────── Public Catalog Endpoints ─────────────

// GET /api/v1/exercises — search, filter, paginate
router.get('/', publicSearchLimiter, validate(queryExercisesSchema), setPublicCache(60, 300, 600), exerciseController.listExercises);

// GET /api/v1/exercises/metadata — canonical taxonomies & defaults (must precede /:id)
router.get('/metadata', publicSearchLimiter, setPublicCache(300, 1800, 3600), exerciseController.getExerciseMetadata);

// GET & POST /api/v1/exercises/smart-search — AI smart search for exercises (Gemini + Heuristic)
router.get('/smart-search', publicSearchLimiter, validate(smartSearchExercisesSchema), setPublicCache(30, 120, 300), exerciseController.smartSearchExercises);
router.post('/smart-search', publicSearchLimiter, validate(smartSearchExercisesSchema), exerciseController.smartSearchExercises);

// POST /api/v1/exercises/discover — Gemini AI lookup & save to shared exercise catalogue
router.post(
  '/discover',
  requireApiAuth,
  authenticateAndSyncUser,
  validate(discoverExerciseSchema),
  exerciseController.discoverExercise
);

// POST & GET /api/v1/exercises/requests — user missing-exercise request with AI vision analysis
router.post(
  '/requests',
  requireApiAuth,
  authenticateAndSyncUser,
  validate(submitExerciseRequestSchema),
  exerciseController.submitExerciseRequest
);

router.get(
  '/requests/mine',
  requireApiAuth,
  authenticateAndSyncUser,
  exerciseController.listMyExerciseRequests
);

router.get(
  '/admin/catalog',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(queryExercisesSchema),
  exerciseController.listAdminExercises
);

// GET /api/v1/exercises/:id/last-performance — ghost value retrieval
router.get(
  '/:id/last-performance',
  requireApiAuth,
  authenticateAndSyncUser,
  validate(exerciseIdParamSchema),
  exerciseController.getLastPerformance
);

// GET /api/v1/exercises/:id — exercise detail with substitutions
router.get('/:id', validate(exerciseIdParamSchema), setPublicCache(60, 300, 600), exerciseController.getExerciseById);

// ───────────── Admin Management Endpoints ─────────────

// POST /api/v1/exercises/bulk — bulk import exercises from spreadsheet/json
router.post(
  '/bulk',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(bulkImportExercisesSchema),
  exerciseController.bulkImportExercises
);

// POST /api/v1/exercises — create new exercise
router.post(
  '/',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(createExerciseSchema),
  exerciseController.createExercise
);

// PUT /api/v1/exercises/:id — update existing exercise
router.put(
  '/:id',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(exerciseIdParamSchema),
  validate(updateExerciseSchema),
  exerciseController.updateExercise
);

// DELETE /api/v1/exercises/:id — delete exercise
router.delete(
  '/:id',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(exerciseIdParamSchema),
  exerciseController.deleteExercise
);

// POST /api/v1/exercises/:id/substitutions — map biomechanical substitute
router.post(
  '/:id/substitutions',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(exerciseIdParamSchema),
  validate(createSubstitutionSchema),
  exerciseController.addSubstitution
);

module.exports = router;
