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

// DELETE /api/v1/routines/:id — Archive routine
router.delete('/:id', validate(routineIdParamSchema), routineController.deleteRoutine);

module.exports = router;
