const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const competitionService = require('../services/competition.service');

/**
 * @desc    List all public competitions
 * @route   GET /api/v1/competitions
 * @access  Public
 */
const listCompetitions = asyncHandler(async (req, res) => {
  const allowPrivate = Boolean(
    req.user && (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN')
  );
  const result = await competitionService.listCompetitions(req.query, { allowPrivate });
  return ApiResponse.success(res, result, 'Competitions retrieved successfully');
});

/**
 * @desc    Get competition details by ID
 * @route   GET /api/v1/competitions/:id
 * @access  Public
 */
const getCompetitionById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user ? req.user._id : null;
  const competition = await competitionService.getCompetitionById(id, userId);
  return ApiResponse.success(res, { competition }, 'Competition details retrieved');
});

/**
 * @desc    Create competition (Organizer / Admin only)
 * @route   POST /api/v1/competitions
 * @access  Private (Organizer / Admin)
 */
const createCompetition = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const competition = await competitionService.createCompetition(req.user._id, data);
  return ApiResponse.created(res, { competition }, 'Competition created successfully');
});

/**
 * @desc    Enroll / join competition
 * @route   POST /api/v1/competitions/:id/join
 * @access  Private
 */
const joinCompetition = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { passcode } = req.body || {};
  const participant = await competitionService.joinCompetition(id, req.user._id, passcode);
  return ApiResponse.success(res, { participant }, 'Successfully registered for competition');
});

/**
 * @desc    Submit workout entry with proof to competition
 * @route   POST /api/v1/competitions/:id/submit
 * @access  Private
 */
const submitEntry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = req.validated?.body || req.body;
  const submission = await competitionService.submitEntry(id, req.user._id, data);
  return ApiResponse.created(res, { submission }, 'Workout entry submitted for verification');
});

/**
 * @desc    Review submission (Organizer / Admin only)
 * @route   PATCH /api/v1/competitions/:id/submissions/:submissionId/review
 * @access  Private (Organizer / Admin)
 */
const reviewSubmission = asyncHandler(async (req, res) => {
  const { id, submissionId } = req.params;
  const reviewData = req.validated?.body || req.body;
  const submission = await competitionService.reviewSubmission(
    id,
    submissionId,
    req.user._id,
    reviewData,
    { reviewerRole: req.user.role }
  );
  return ApiResponse.success(res, { submission }, `Submission ${reviewData.status.toLowerCase()}`);
});

/**
 * @desc    Get organizer verification review queue
 * @route   GET /api/v1/competitions/:id/review-queue
 * @access  Private (Organizer / Admin)
 */
const getReviewQueue = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await competitionService.getReviewQueue(id, req.query, {
    reviewerId: req.user._id,
    reviewerRole: req.user.role,
  });
  return ApiResponse.success(res, result, 'Verification queue retrieved');
});

/**
 * @desc    Delete competition (Admin / Super Admin only)
 * @route   DELETE /api/v1/competitions/:id
 * @access  Private (Admin)
 */
const deleteCompetition = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await competitionService.deleteCompetition(id);
  return ApiResponse.success(res, null, 'Competition deleted successfully');
});

/**
 * @desc    Get competition leaderboard rankings
 * @route   GET /api/v1/competitions/:id/leaderboard
 * @access  Public
 */
const getCompetitionLeaderboard = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await competitionService.getCompetitionLeaderboard(id, req.query);
  return ApiResponse.success(res, result, 'Competition leaderboard retrieved');
});

module.exports = {
  listCompetitions,
  getCompetitionById,
  createCompetition,
  joinCompetition,
  submitEntry,
  reviewSubmission,
  getReviewQueue,
  deleteCompetition,
  getCompetitionLeaderboard,
};
