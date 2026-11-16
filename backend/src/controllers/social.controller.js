const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const socialService = require('../services/social.service');

/**
 * @desc    Get social feed posts
 * @route   GET /api/v1/social/feed
 * @access  Private
 */
const getSocialFeed = asyncHandler(async (req, res) => {
  const result = await socialService.getSocialFeed(req.user._id, req.query);
  return ApiResponse.success(res, result, 'Social feed retrieved');
});

/**
 * @desc    Share workout to community feed
 * @route   POST /api/v1/social/posts
 * @access  Private
 */
const createPost = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const post = await socialService.createPost(req.user._id, data);
  return ApiResponse.created(res, { post }, 'Post published to feed');
});

/**
 * @desc    Toggle kudos on post
 * @route   POST /api/v1/social/posts/:id/kudos
 * @access  Private
 */
const toggleKudos = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await socialService.toggleKudos(id, req.user._id);
  return ApiResponse.success(res, result, result.hasKudos ? 'Kudos added' : 'Kudos removed');
});

/**
 * @desc    Create a new team
 * @route   POST /api/v1/social/teams
 * @access  Private
 */
const createTeam = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const team = await socialService.createTeam(req.user._id, data);
  return ApiResponse.created(res, { team }, 'Team created successfully');
});

/**
 * @desc    List public teams
 * @route   GET /api/v1/social/teams
 * @access  Public
 */
const listTeams = asyncHandler(async (req, res) => {
  const result = await socialService.listTeams(req.query);
  return ApiResponse.success(res, result, 'Teams retrieved');
});

/**
 * @desc    Join a team
 * @route   POST /api/v1/social/teams/:id/join
 * @access  Private
 */
const joinTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { passcode } = req.body || {};
  const member = await socialService.joinTeam(id, req.user._id, passcode);
  return ApiResponse.success(res, { member }, 'Joined team successfully');
});

/**
 * @desc    Leave a team
 * @route   POST /api/v1/social/teams/:id/leave
 * @access  Private
 */
const leaveTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await socialService.leaveTeam(id, req.user._id);
  return ApiResponse.success(res, result, result.message);
});

/**
 * @desc    Submit a safety report
 * @route   POST /api/v1/social/reports
 * @access  Private
 */
const fileReport = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const report = await socialService.fileReport(req.user._id, data);
  return ApiResponse.created(res, { report }, 'Report submitted for moderation review');
});

/**
 * @desc    Block or mute a user
 * @route   POST /api/v1/social/blocks/:targetUserId
 * @access  Private
 */
const blockUser = asyncHandler(async (req, res) => {
  const { targetUserId } = req.params;
  const { isMuted } = req.body || {};
  const block = await socialService.blockUser(req.user._id, targetUserId, Boolean(isMuted));
  return ApiResponse.success(res, { block }, 'User blocked successfully');
});

/**
 * @desc    Unblock a user
 * @route   DELETE /api/v1/social/blocks/:targetUserId
 * @access  Private
 */
const unblockUser = asyncHandler(async (req, res) => {
  const { targetUserId } = req.params;
  const result = await socialService.unblockUser(req.user._id, targetUserId);
  return ApiResponse.success(res, result, result.message);
});

module.exports = {
  getSocialFeed,
  createPost,
  toggleKudos,
  createTeam,
  listTeams,
  joinTeam,
  leaveTeam,
  fileReport,
  blockUser,
  unblockUser,
};
