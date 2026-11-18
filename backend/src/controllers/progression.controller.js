const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { ProfileModel } = require('../models/profile.model');
const { calculateLevelFromXp, calculateBloodLevelFromBlood } = require('../constants/ranks.constants');
const progressionService = require('../services/progression.service');
const personalRecordService = require('../services/personalRecord.service');

/**
 * @desc    Get user's current progression state (XP + Blood)
 * @route   GET /api/v1/progression/state
 * @access  Private
 */
const getMyProgression = asyncHandler(async (req, res) => {
  const profile = await ProfileModel.findOne({ userId: req.user._id }).lean();
  if (!profile) {
    throw ApiError.notFound('Profile not found');
  }
  const xpData = calculateLevelFromXp(profile.totalXp || 0);
  const bloodData = calculateBloodLevelFromBlood(profile.blood || 0);

  return ApiResponse.success(
    res,
    {
      totalXp: profile.totalXp || 0,
      currentLevel: xpData.level,
      reaperRank: xpData.rankId,
      rankInfo: xpData,
      isXpMaxed: profile.isXpMaxed || xpData.isMaxXp,
      blood: profile.blood || 0,
      bloodLevel: bloodData.bloodLevel,
      bloodRank: bloodData.bloodRankId,
      bloodInfo: bloodData,
    },
    'Progression status retrieved'
  );
});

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
  const profile = await ProfileModel.findOne({ userId: req.user._id }).select('timezone').lean();
  const result = await progressionService.claimSanctuaryOfRest(req.user._id, profile?.timezone);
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
  getMyProgression,
  getProgressionHistory,
  claimSanctuaryOfRest,
  getPersonalRecords,
};
