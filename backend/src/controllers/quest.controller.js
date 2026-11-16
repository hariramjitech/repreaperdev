const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const questService = require('../services/quest.service');

/**
 * @desc    Get athlete's daily quests for today
 * @route   GET /api/v1/quests/daily
 * @access  Private
 */
const getDailyQuests = asyncHandler(async (req, res) => {
  const quests = await questService.getDailyQuests(req.user._id);
  return ApiResponse.success(res, { quests }, 'Daily quests retrieved');
});

/**
 * @desc    Claim reward for completed quest
 * @route   POST /api/v1/quests/:id/claim
 * @access  Private
 */
const claimQuest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await questService.claimQuestReward(req.user._id, id);
  return ApiResponse.success(res, result, result.message);
});

module.exports = {
  getDailyQuests,
  claimQuest,
};
