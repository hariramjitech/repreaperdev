const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const profileService = require('../services/profile.service');

/**
 * @desc    Get the authenticated user's own profile with rank data
 * @route   GET /api/v1/profile/me
 * @access  Private
 */
const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.getMyProfile(req.user._id);

  return ApiResponse.success(res, { profile }, 'Profile retrieved successfully');
});

/**
 * @desc    Get a public athlete profile by userId
 * @route   GET /api/v1/profile/:userId
 * @access  Private (authenticated users only)
 */
const getPublicProfile = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!userId || !userId.match(/^[0-9a-fA-F]{24}$/)) {
    throw ApiError.badRequest('Invalid user ID format.');
  }

  const profile = await profileService.getPublicProfile(userId, req.user._id);

  return ApiResponse.success(res, { profile }, 'Profile retrieved successfully');
});

/**
 * @desc    Update the authenticated user's profile
 * @route   PUT /api/v1/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const updates = req.validated?.body || req.body;
  const isMinor = req.user.isMinor || false;

  const profile = await profileService.updateProfile(req.user._id, updates, isMinor);

  return ApiResponse.success(res, { profile }, 'Profile updated successfully');
});

/**
 * @desc    Complete the onboarding wizard
 * @route   POST /api/v1/profile/onboarding
 * @access  Private
 */
const completeOnboarding = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const isMinor = req.user.isMinor || false;

  const profile = await profileService.completeOnboarding(req.user._id, data, isMinor);

  return ApiResponse.success(res, { profile }, 'Onboarding completed successfully');
});

/**
 * @desc    Get the 7 Reaper Ranks reference data
 * @route   GET /api/v1/profile/ranks
 * @access  Public
 */
const getReaperRanks = asyncHandler(async (req, res) => {
  const { REAPER_RANKS, XP_CONSTANTS } = require('../constants/ranks.constants');

  return ApiResponse.success(
    res,
    {
      ranks: REAPER_RANKS.map((r) => ({
        id: r.id,
        name: r.name,
        minLevel: r.minLevel,
        maxLevel: r.maxLevel === Infinity ? null : r.maxLevel,
        minXp: r.minXp,
        maxXp: r.maxXp === Infinity ? null : r.maxXp,
        badgeColor: r.badgeColor,
        borderStyle: r.borderStyle,
        title: r.title,
        cosmetics: r.cosmetics,
      })),
      xpConstants: {
        dailyWorkoutCap: XP_CONSTANTS.DAILY_WORKOUT_XP_CAP,
        dailyQuestCap: XP_CONSTANTS.DAILY_QUEST_XP_CAP,
        dailyTotalCap: XP_CONSTANTS.DAILY_TOTAL_XP_CAP,
        restDayXp: XP_CONSTANTS.REST_DAY_XP,
        weeklyAdherenceBonus: XP_CONSTANTS.WEEKLY_ADHERENCE_BONUS,
      },
    },
    'Reaper Ranks retrieved successfully'
  );
});

module.exports = {
  getMyProfile,
  getPublicProfile,
  updateProfile,
  completeOnboarding,
  getReaperRanks,
};
