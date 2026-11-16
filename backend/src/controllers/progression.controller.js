const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const progressionService = require('../services/progression.service');
const personalRecordService = require('../services/personalRecord.service');

/**
 * @desc    Get user's progression ledger history
 * @route   GET /api/v1/progression/history
 * @access  Private
 */
const getProgressionHistory = asyncHandler(async (req, res) => {
  const result = await progressionService.getProgressionHistory(req.user._id, req.query);
  return ApiResponse.success(res, result, 'Progression ledger history retrieved');
});

/**
 * @desc    Claim Sanctuary of Rest recovery XP (+75 XP on rest days)
 * @route   POST /api/v1/progression/sanctuary-of-rest
 * @access  Private
 */
const claimSanctuaryOfRest = asyncHandler(async (req, res) => {
  const result = await progressionService.claimSanctuaryOfRest(req.user._id);
  return ApiResponse.success(res, result, result.message);
});

/**
 * @desc    Get user's personal records (all-time PRs)
 * @route   GET /api/v1/progression/records
 * @access  Private
 */
const getPersonalRecords = asyncHandler(async (req, res) => {
  const records = await personalRecordService.getUserPersonalRecords(req.user._id);
  return ApiResponse.success(res, { records }, 'Personal records retrieved');
});

module.exports = {
  getProgressionHistory,
  claimSanctuaryOfRest,
  getPersonalRecords,
};
