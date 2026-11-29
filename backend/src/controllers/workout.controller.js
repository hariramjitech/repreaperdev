const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const workoutService = require('../services/workout.service');

/**
 * @desc    Start a new workout session (or return existing active)
 * @route   POST /api/v1/workouts
 * @access  Private
 */
const startWorkout = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const workout = await workoutService.startWorkout(req.user._id, data);
  return ApiResponse.created(res, { workout }, 'Workout session initialized');
});

/**
 * @desc    Get currently active in-progress workout
 * @route   GET /api/v1/workouts/active
 * @access  Private
 */
const getActiveWorkout = asyncHandler(async (req, res) => {
  const workout = await workoutService.getActiveSession(req.user._id);
  return ApiResponse.success(res, { workout }, 'Active workout session retrieved');
});

const pauseWorkout = asyncHandler(async (req, res) => {
  const workout = await workoutService.pauseWorkout(req.params.id, req.user._id);
  return ApiResponse.success(res, { workout }, 'Workout session paused');
});

const resumeWorkout = asyncHandler(async (req, res) => {
  const workout = await workoutService.resumeWorkout(req.params.id, req.user._id);
  return ApiResponse.success(res, { workout }, 'Workout session resumed');
});

/**
 * @desc    Sync sets into an active workout session
 * @route   PATCH /api/v1/workouts/:id/sets
 * @access  Private
 */
const syncSets = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { sets, expectedRevision, title, notes } = req.validated?.body || req.body;
  const workout = await workoutService.syncWorkoutSets(id, req.user._id, sets, expectedRevision, { title, notes });
  return ApiResponse.success(res, { workout }, 'Workout sets synchronized');
});

/**
 * @desc    Complete and finalize workout session
 * @route   POST /api/v1/workouts/:id/complete
 * @access  Private
 */
const completeWorkout = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = req.validated?.body || req.body;
  const result = await workoutService.completeWorkout(id, req.user._id, data);
  return ApiResponse.success(res, result, result.message);
});

/**
 * @desc    Discard an in-progress workout session
 * @route   POST /api/v1/workouts/:id/discard
 * @access  Private
 */
const discardWorkout = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await workoutService.discardWorkout(id, req.user._id);
  return ApiResponse.success(res, result, 'Workout session discarded');
});

/**
 * @desc    Get workout history with pagination
 * @route   GET /api/v1/workouts
 * @access  Private
 */
const getWorkoutHistory = asyncHandler(async (req, res) => {
  const result = await workoutService.getWorkoutHistory(req.user._id, req.query);
  return ApiResponse.success(res, result, 'Workout history retrieved');
});

/**
 * @desc    Get workout session details
 * @route   GET /api/v1/workouts/:id
 * @access  Private
 */
const getWorkoutById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const workout = await workoutService.getWorkoutById(id, req.user._id);
  return ApiResponse.success(res, { workout }, 'Workout details retrieved');
});

/**
 * @desc    Update workout session details or logged sets
 * @route   PUT /api/v1/workouts/:id
 * @access  Private
 */
const updateWorkout = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = req.validated?.body || req.body;
  const workout = await workoutService.updateWorkout(id, req.user._id, data);
  return ApiResponse.success(res, { workout }, 'Workout session updated');
});

/**
 * @desc    Delete workout session and revert all associated progression/PRs
 * @route   DELETE /api/v1/workouts/:id
 * @access  Private
 */
const deleteWorkout = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await workoutService.deleteWorkout(id, req.user._id);
  return ApiResponse.success(res, result, result.message);
});

/**
 * @desc    Get progressive overload tracking and analytics
 * @route   GET /api/v1/workouts/analytics/progressive-overload
 * @access  Private
 */
const getProgressiveOverload = asyncHandler(async (req, res) => {
  const result = await workoutService.getProgressiveOverloadAnalytics(req.user._id, req.query);
  return ApiResponse.success(res, result, 'Progressive overload analytics retrieved successfully');
});

module.exports = {
  startWorkout,
  getActiveWorkout,
  pauseWorkout,
  resumeWorkout,
  syncSets,
  completeWorkout,
  discardWorkout,
  getWorkoutHistory,
  getWorkoutById,
  updateWorkout,
  deleteWorkout,
  getProgressiveOverload,
};
