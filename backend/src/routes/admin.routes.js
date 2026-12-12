const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { UserRoles } = require('../constants/roles.constants');
const {
  inviteMemberSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  manualXpAdjustSchema,
  actionReportSchema,
  userIdParamSchema,
  reportIdParamSchema,
  deleteUserSchema,
  listExerciseRequestsSchema,
  approveExerciseRequestSchema,
  rejectExerciseRequestSchema,
} = require('../validators/admin.validator');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

// Strict authorization: all admin routes require ADMIN or SUPER_ADMIN role
router.use(
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN)
);

// Platform stats
router.get('/stats', adminController.getPlatformStats);

// User management
router.get('/users', adminController.listUsers);
router.post('/users', validate(inviteMemberSchema), adminController.inviteMember);
router.get('/users/:userId', validate(userIdParamSchema), adminController.getUserDetails);
router.delete('/users/:userId', validate(deleteUserSchema), adminController.deleteUser);

// Pending invitations
router.get('/invitations', adminController.listPendingInvitations);

// Role elevation (Super Admin only)
router.patch(
  '/users/:userId/role',
  requireRole(UserRoles.SUPER_ADMIN),
  validate(userIdParamSchema),
  validate(updateUserRoleSchema),
  adminController.updateUserRole
);

// User status (Suspension / Activation)
router.patch(
  '/users/:userId/status',
  validate(userIdParamSchema),
  validate(updateUserStatusSchema),
  adminController.updateUserStatus
);

// Manual XP adjustment (with audit trail)
router.post(
  '/users/:userId/adjust-xp',
  validate(userIdParamSchema),
  validate(manualXpAdjustSchema),
  adminController.adjustUserXp
);

// Audit logs
router.get('/audit-logs', adminController.getAuditLogs);

// Moderation reports
router.get('/reports', adminController.listReports);
router.patch(
  '/reports/:id/resolve',
  validate(reportIdParamSchema),
  validate(actionReportSchema),
  adminController.resolveReport
);

// System health & telemetry
router.get('/system', adminController.getSystemStatus);

// India DPDP data export
router.get(
  '/users/:userId/dpdp-export',
  validate(userIdParamSchema),
  adminController.exportUserDataDpdp
);

// Exercise requests (AI-analyzed user submissions)
router.get('/exercise-requests', validate(listExerciseRequestsSchema), adminController.listExerciseRequests);
router.post('/exercise-requests/:id/approve', validate(approveExerciseRequestSchema), adminController.approveExerciseRequest);
router.post('/exercise-requests/:id/reject', validate(rejectExerciseRequestSchema), adminController.rejectExerciseRequest);

module.exports = router;
