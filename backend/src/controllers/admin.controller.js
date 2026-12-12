const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const adminService = require('../services/admin.service');
const exerciseRequestService = require('../services/exerciseRequest.service');
const { getClientIp } = require('../utils/requestIp');

/**
 * @desc    Get Admin Dashboard platform overview statistics
 * @route   GET /api/v1/admin/stats
 * @access  Private (Admin / Super Admin)
 */
const getPlatformStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getPlatformStats();
  return ApiResponse.success(res, { stats }, 'Platform statistics retrieved');
});

/**
 * @desc    Search and manage users
 * @route   GET /api/v1/admin/users
 * @access  Private (Admin / Super Admin)
 */
const listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.query);
  return ApiResponse.success(res, result, 'User directory retrieved');
});

/**
 * @desc    Update user role (elevate/demote)
 * @route   PATCH /api/v1/admin/users/:userId/role
 * @access  Private (Super Admin)
 */
const updateUserRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role, reason } = req.validated?.body || req.body;
  const ipAddress = getClientIp(req);
  const user = await adminService.updateUserRole(req.user._id, userId, role, reason, ipAddress);
  return ApiResponse.success(res, { user }, 'User role updated successfully');
});

/**
 * @desc    Suspend or activate user
 * @route   PATCH /api/v1/admin/users/:userId/status
 * @access  Private (Admin / Super Admin)
 */
const updateUserStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { status, reason } = req.validated?.body || req.body;
  const ipAddress = getClientIp(req);
  const user = await adminService.updateUserStatus(
    req.user._id,
    userId,
    status,
    reason,
    ipAddress,
    { actorRole: req.user.role }
  );
  return ApiResponse.success(res, { user }, 'User status updated successfully');
});

/**
 * @desc    Manual XP adjustment with audit trail
 * @route   POST /api/v1/admin/users/:userId/adjust-xp
 * @access  Private (Admin / Super Admin)
 */
const adjustUserXp = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { xpDelta, reason } = req.validated?.body || req.body;
  const ipAddress = getClientIp(req);
  const result = await adminService.adjustUserXp(req.user._id, userId, xpDelta, reason, ipAddress);
  return ApiResponse.success(res, result, 'User XP adjusted successfully');
});

/**
 * @desc    Get immutable audit logs
 * @route   GET /api/v1/admin/audit-logs
 * @access  Private (Admin / Super Admin)
 */
const getAuditLogs = asyncHandler(async (req, res) => {
  const result = await adminService.getAuditLogs(req.query);
  return ApiResponse.success(res, result, 'Audit logs retrieved');
});

/**
 * @desc    Review and resolve safety report
 * @route   PATCH /api/v1/admin/reports/:id/resolve
 * @access  Private (Admin / Super Admin)
 */
const resolveReport = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = req.validated?.body || req.body;
  const ipAddress = getClientIp(req);
  const report = await adminService.resolveReport(req.user._id, id, data, ipAddress);
  return ApiResponse.success(res, { report }, 'Report resolved successfully');
});

/**
 * @desc    List moderation / safety reports
 * @route   GET /api/v1/admin/reports
 * @access  Private (Admin / Super Admin)
 */
const listReports = asyncHandler(async (req, res) => {
  const result = await adminService.listReports(req.query);
  return ApiResponse.success(res, result, 'Moderation reports retrieved');
});

/**
 * @desc    Get runtime system status and diagnostic telemetry
 * @route   GET /api/v1/admin/system
 * @access  Private (Admin / Super Admin)
 */
const getSystemStatus = asyncHandler(async (req, res) => {
  const status = await adminService.getSystemStatus();
  return ApiResponse.success(res, { status }, 'System status retrieved');
});

/**
 * @desc    Export user data for India DPDP Act compliance
 * @route   GET /api/v1/admin/users/:userId/dpdp-export
 * @access  Private (Admin / Super Admin)
 */
const exportUserDataDpdp = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const ipAddress = getClientIp(req);
  const result = await adminService.exportUserDataDpdp(userId, {
    actorId: req.user._id,
    ipAddress,
  });
  return ApiResponse.success(res, result, 'DPDP user archive generated');
});

/**
 * @desc    Get user detailed dossier with stats
 * @route   GET /api/v1/admin/users/:userId
 * @access  Private (Admin / Super Admin)
 */
const getUserDetails = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const result = await adminService.getUserDetails(userId);
  return ApiResponse.success(res, result, 'User dossier retrieved');
});

/**
 * @desc    Send a Clerk invitation email and create a pending invitation record
 * @route   POST /api/v1/admin/users
 * @access  Private (Admin / Super Admin)
 */
const inviteMember = asyncHandler(async (req, res) => {
  const ipAddress = getClientIp(req);
  const data = req.validated?.body || req.body;
  const result = await adminService.inviteMember(req.user._id, data, ipAddress, {
    actorRole: req.user.role,
  });
  return ApiResponse.created(res, result, 'Invitation sent successfully');
});

/**
 * @desc    List all pending (not yet accepted) member invitations
 * @route   GET /api/v1/admin/invitations
 * @access  Private (Admin / Super Admin)
 */
const listPendingInvitations = asyncHandler(async (req, res) => {
  const result = await adminService.listPendingInvitations();
  return ApiResponse.success(res, result, 'Pending invitations retrieved');
});

/**
 * @desc    Permanently delete a user and all associated data
 * @route   DELETE /api/v1/admin/users/:userId
 * @access  Private (Admin / Super Admin)
 */
const deleteUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { reason } = req.validated?.body || req.body || {};
  const ipAddress = getClientIp(req);
  const result = await adminService.deleteUser(req.user._id, userId, reason, ipAddress, {
    actorRole: req.user.role,
  });
  return ApiResponse.success(res, result, 'User and all associated records permanently deleted');
});

const listExerciseRequests = asyncHandler(async (req, res) => {
  const query = req.validated?.query || req.query;
  const result = await exerciseRequestService.listAdminExerciseRequests(query);
  return ApiResponse.success(res, result, 'Exercise requests retrieved');
});

const approveExerciseRequest = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const overrides = req.validated?.body || req.body || {};
  const ipAddress = getClientIp(req);
  const result = await exerciseRequestService.approveExerciseRequest(id, req.user._id, overrides, ipAddress);
  return ApiResponse.success(res, result, 'Exercise request approved and published to catalog');
});

const rejectExerciseRequest = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const { adminNotes = '' } = req.validated?.body || req.body || {};
  const ipAddress = getClientIp(req);
  const result = await exerciseRequestService.rejectExerciseRequest(
    id,
    req.user._id,
    adminNotes,
    ipAddress
  );
  return ApiResponse.success(res, result, 'Exercise request rejected');
});

module.exports = {
  getPlatformStats,
  listUsers,
  getUserDetails,
  inviteMember,
  listPendingInvitations,
  updateUserRole,
  updateUserStatus,
  adjustUserXp,
  deleteUser,
  getAuditLogs,
  resolveReport,
  listReports,
  getSystemStatus,
  exportUserDataDpdp,
  listExerciseRequests,
  approveExerciseRequest,
  rejectExerciseRequest,
};
