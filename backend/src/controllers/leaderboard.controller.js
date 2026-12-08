const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const leaderboardService = require('../services/leaderboard.service');

/**
 * @desc    Get Global all-time XP Leaderboard
 * @route   GET /api/v1/leaderboards/global
 * @access  Public
 */
const getGlobalLeaderboard = asyncHandler(async (req, res) => {
  const result = await leaderboardService.getGlobalLeaderboard(req.query);
  if (typeof res.set === 'function') {
    res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
  }
  return ApiResponse.success(res, result, 'Global leaderboard retrieved successfully');
});

/**
 * @desc    Get Weekly rolling 7-day XP Leaderboard
 * @route   GET /api/v1/leaderboards/weekly
 * @access  Public
 */
const getWeeklyLeaderboard = asyncHandler(async (req, res) => {
  const result = await leaderboardService.getWeeklyLeaderboard(req.query);
  if (typeof res.set === 'function') {
    res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
  }
  return ApiResponse.success(res, result, 'Weekly leaderboard retrieved successfully');
});

/**
 * @desc    Get Competition tournament Leaderboard
 * @route   GET /api/v1/leaderboards/competition/:id
 * @access  Public
 */
const getCompetitionLeaderboard = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await leaderboardService.getCompetitionLeaderboard(id, req.query);
  if (typeof res.set === 'function') {
    res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
  }
  return ApiResponse.success(res, result, 'Competition leaderboard retrieved successfully');
});

/**
 * @desc    Get Blood Ascendance Leaderboard
 * @route   GET /api/v1/leaderboards/blood
 * @access  Public
 */
const getBloodLeaderboard = asyncHandler(async (req, res) => {
  const result = await leaderboardService.getBloodLeaderboard(req.query);
  if (typeof res.set === 'function') {
    res.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
  }
  return ApiResponse.success(res, result, 'Blood leaderboard retrieved successfully');
});

module.exports = {
  getGlobalLeaderboard,
  getWeeklyLeaderboard,
  getCompetitionLeaderboard,
  getBloodLeaderboard,
};
