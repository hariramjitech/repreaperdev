const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const routineService = require('../services/routine.service');

/**
 * @desc    Get user's routines and system templates
 * @route   GET /api/v1/routines
 * @access  Private
 */
const getUserRoutines = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const routines = await routineService.getUserRoutines(req.user._id, req.query);
  return ApiResponse.success(res, { routines }, 'Routines retrieved successfully');
});

/**
 * @desc    Get routine details by ID
 * @route   GET /api/v1/routines/:id
 * @access  Private
 */
const getRoutineById = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');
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

/**
 * @desc    Build an auto-generated routine preview without saving it
 * @route   POST /api/v1/routines/preview
 * @access  Private
 */
const previewRoutine = asyncHandler(async (req, res) => {
  const overrides = req.validated?.body || req.body;
  const draft = await routineService.previewAutoRoutine(req.user._id, overrides);
  return ApiResponse.success(res, { draft }, 'Routine preview generated; save it to add it to your routines.');
});

const listAdminTemplates = asyncHandler(async (req, res) => {
  const routines = await routineService.listAdminTemplates();
  return ApiResponse.success(res, { routines }, 'Routine templates retrieved successfully');
});

const createAdminTemplate = asyncHandler(async (req, res) => {
  const template = await routineService.createAdminTemplate(req.validated?.body || req.body);
  return ApiResponse.created(res, { template }, 'Routine template created successfully');
});

const updateAdminTemplate = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const template = await routineService.updateAdminTemplate(id, req.validated?.body || req.body);
  return ApiResponse.success(res, { template }, 'Routine template updated successfully');
});

const archiveAdminTemplate = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const result = await routineService.archiveAdminTemplate(id);
  return ApiResponse.success(res, result, 'Routine template archived successfully');
});

const toggleRoutineActive = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const { isActive } = req.validated?.body || req.body || {};
  const routine = await routineService.toggleRoutineActive(id, req.user._id, isActive);
  return ApiResponse.success(res, { routine }, 'Routine active state updated');
});

const addExerciseToRoutine = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const data = req.validated?.body || req.body;
  const routine = await routineService.addExerciseToRoutine(id, req.user._id, data);
  return ApiResponse.success(res, { routine }, 'Exercise added to routine');
});

const removeExerciseFromRoutine = asyncHandler(async (req, res) => {
  const { id, exerciseId } = req.validated?.params || req.params;
  const { dayNumber } = req.validated?.query || req.query || {};
  const routine = await routineService.removeExerciseFromRoutine(id, req.user._id, exerciseId, dayNumber);
  return ApiResponse.success(res, { routine }, 'Exercise removed from routine');
});

const reorderRoutineExercises = asyncHandler(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const data = req.validated?.body || req.body;
  const routine = await routineService.reorderRoutineExercises(id, req.user._id, data);
  return ApiResponse.success(res, { routine }, 'Routine exercises reordered');
});

const createRoutineFromWorkout = asyncHandler(async (req, res) => {
  const { workoutId } = req.validated?.params || req.params;
  const data = req.validated?.body || req.body || {};
  const routine = await routineService.createRoutineFromWorkout(req.user._id, workoutId, data);
  return ApiResponse.created(res, { routine }, 'Routine created from workout successfully');
});

const updateRoutineFromWorkout = asyncHandler(async (req, res) => {
  const { id, workoutId } = req.validated?.params || req.params;
  const data = req.validated?.body || req.body || {};
  const routine = await routineService.updateRoutineFromWorkout(id, req.user._id, workoutId, data);
  return ApiResponse.success(res, { routine }, 'Routine updated from workout successfully');
});

module.exports = {
  getUserRoutines,
  getRoutineById,
  createRoutine,
  updateRoutine,
  deleteRoutine,
  toggleRoutineActive,
  addExerciseToRoutine,
  removeExerciseFromRoutine,
  reorderRoutineExercises,
  createRoutineFromWorkout,
  updateRoutineFromWorkout,
  generateRoutine,
  previewRoutine,
  listAdminTemplates,
  createAdminTemplate,
  updateAdminTemplate,
  archiveAdminTemplate,
};
