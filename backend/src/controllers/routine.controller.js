const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const routineService = require('../services/routine.service');

/**
 * @desc    Get user's routines and system templates
 * @route   GET /api/v1/routines
 * @access  Private
 */
const getUserRoutines = asyncHandler(async (req, res) => {
  const routines = await routineService.getUserRoutines(req.user._id);
  return ApiResponse.success(res, { routines }, 'Routines retrieved successfully');
});

/**
 * @desc    Get routine details by ID
 * @route   GET /api/v1/routines/:id
 * @access  Private
 */
const getRoutineById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const routine = await routineService.getRoutineById(id, req.user._id);
  return ApiResponse.success(res, { routine }, 'Routine retrieved successfully');
});

/**
 * @desc    Create a custom routine
 * @route   POST /api/v1/routines
 * @access  Private
 */
const createRoutine = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const routine = await routineService.createRoutine(req.user._id, data);
  return ApiResponse.created(res, { routine }, 'Workout routine created successfully');
});

/**
 * @desc    Update a routine
 * @route   PUT /api/v1/routines/:id
 * @access  Private
 */
const updateRoutine = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.validated?.body || req.body;
  const routine = await routineService.updateRoutine(id, req.user._id, updates);
  return ApiResponse.success(res, { routine }, 'Workout routine updated successfully');
});

/**
 * @desc    Archive / delete a routine
 * @route   DELETE /api/v1/routines/:id
 * @access  Private
 */
const deleteRoutine = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await routineService.deleteRoutine(id, req.user._id);
  return ApiResponse.success(res, result, 'Workout routine archived successfully');
});

/**
 * @desc    Auto-generate a routine based on onboarding/profile goals
 * @route   POST /api/v1/routines/generate
 * @access  Private
 */
const generateRoutine = asyncHandler(async (req, res) => {
  const overrides = req.validated?.body || req.body;
  const routine = await routineService.generateAutoRoutine(req.user._id, overrides);
  return ApiResponse.created(res, { routine }, 'Personalized routine generated successfully');
});

module.exports = {
  getUserRoutines,
  getRoutineById,
  createRoutine,
  updateRoutine,
  deleteRoutine,
  generateRoutine,
};
