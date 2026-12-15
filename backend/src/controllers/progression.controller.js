const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { ProfileModel } = require('../models/profile.model');
const {
  calculateLevelFromXp,
  calculateBloodLevelFromBlood,
  calculateParagonFromOverflow,
  buildEnrichedProfilePayload,
  XP_CONSTANTS,
  RANK_BANDS,
  BLOOD_BANDS,
  MAX_XP,
  MAX_BLOOD,
  PARAGON_STEP,
} = require('../constants/ranks.constants');
const progressionService = require('../services/progression.service');
const personalRecordService = require('../services/personalRecord.service');

/**
 * @desc    Get user's current progression state (XP + Blood)
 * @route   GET /api/v1/progression/state
 * @access  Private
 */
const getMyProgression = asyncHandler(async (req, res) => {
  const rawQuery = ProfileModel.findOne({ userId: req.user._id });
  const rawProfile =
    rawQuery && typeof rawQuery.then === 'function'
      ? await rawQuery
      : typeof rawQuery?.lean === 'function'
        ? await rawQuery.lean()
        : rawQuery;
  if (!rawProfile) {
    throw ApiError.notFound('Profile not found');
  }
  const reconciled = await progressionService
    .reconcileProfileFromLedger(req.user._id, { profile: rawProfile })
    .catch(() => rawProfile);
  const profile = reconciled?.toObject ? reconciled.toObject() : reconciled;
  const enriched = buildEnrichedProfilePayload(profile);
  const xpData = calculateLevelFromXp(profile.totalXp || 0);
  const isXpMaxed = Boolean(profile.isXpMaxed || xpData.isMaxXp);
  const bloodData = calculateBloodLevelFromBlood(profile.blood || 0);
  const paragonData = calculateParagonFromOverflow(profile.paragonXp || 0);
  const isBloodMaxed = isXpMaxed && bloodData.isMaxBlood;
  const dailyBudget = await progressionService.getDailyProgressionBudget(
    req.user._id,
    profile.timezone
  );

  return ApiResponse.success(
    res,
    {
      totalXp: profile.totalXp || 0,
      totalWorkouts: profile.totalWorkouts || 0,
      totalReps: profile.totalReps || 0,
      totalVolumeKg: profile.totalVolumeKg || 0,
      currentLevel: xpData.level,
      reaperRank: xpData.rankId,
      rankInfo: enriched.rankInfo || xpData,
      levelProgress: enriched.levelProgress || null,
      nextRankInfo: enriched.nextRankInfo || null,
      isXpMaxed,
      blood: profile.blood || 0,
      bloodLevel: isXpMaxed ? bloodData.bloodLevel : 0,
      bloodRank: isXpMaxed ? bloodData.bloodRankId : 'NONE',
      bloodInfo: isXpMaxed ? bloodData : null,
      isBloodMaxed,
      paragonXp: profile.paragonXp || 0,
      paragonLevel: paragonData.paragonLevel,
      paragonInfo: isBloodMaxed ? paragonData : null,
      badges: Array.isArray(profile.badges) ? profile.badges : [],
      streakInfo: enriched.streakInfo || null,
      dailyBudget,
      maxXp: MAX_XP,
      maxBlood: MAX_BLOOD,
      paragonStep: PARAGON_STEP,
      xpRules: XP_CONSTANTS,
      rankBands: RANK_BANDS,
      bloodBands: BLOOD_BANDS,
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
