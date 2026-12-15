const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const exerciseService = require('../services/exercise.service');
const exerciseRequestService = require('../services/exerciseRequest.service');
const workoutService = require('../services/workout.service');

/**
 * @desc    List and search exercises with filtering
 * @route   GET /api/v1/exercises
 * @access  Public
 */
const listExercises = asyncHandler(async (req, res) => {
  const result = await exerciseService.listExercises(req.validated?.query || req.query);
  return ApiResponse.success(res, result, 'Exercises retrieved successfully');
});

/**
 * @desc    Get canonical exercise taxonomies and defaults
 * @route   GET /api/v1/exercises/metadata
 * @access  Public
 */
const getExerciseMetadata = asyncHandler(async (_req, res) => {
  const metadata = exerciseService.getExerciseMetadata();
  return ApiResponse.success(res, metadata, 'Exercise metadata retrieved successfully');
});

const listAdminExercises = asyncHandler(async (req, res) => {
  const result = await exerciseService.listExercises(req.validated?.query || req.query, true);
  return ApiResponse.success(res, result, 'Exercise catalogue retrieved successfully');
});

/**
 * @desc    Get exercise details with substitutions
 * @route   GET /api/v1/exercises/:id
 * @access  Public
 */
const getExerciseById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const exercise = await exerciseService.getExerciseById(id);
  return ApiResponse.success(res, { exercise }, 'Exercise retrieved successfully');
});

/**
 * @desc    Create new exercise (Admin/Super Admin only)
 * @route   POST /api/v1/exercises
 * @access  Private (Admin)
 */
const createExercise = asyncHandler(async (req, res) => {
  const data = req.validated?.body || req.body;
  const exercise = await exerciseService.createExercise(data);
  return ApiResponse.created(res, { exercise }, 'Exercise created successfully');
});

/**
 * @desc    Update existing exercise (Admin/Super Admin only)
 * @route   PUT /api/v1/exercises/:id
 * @access  Private (Admin)
 */
const updateExercise = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.validated?.body || req.body;
  const exercise = await exerciseService.updateExercise(id, updates);
  return ApiResponse.success(res, { exercise }, 'Exercise updated successfully');
});

/**
 * @desc    Add substitution mapping to exercise (Admin/Super Admin only)
 * @route   POST /api/v1/exercises/:id/substitutions
 * @access  Private (Admin)
 */
const addSubstitution = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = req.validated?.body || req.body;
  const substitution = await exerciseService.addSubstitution(id, data);
  return ApiResponse.created(res, { substitution }, 'Substitution mapped successfully');
});

/**
 * @desc    Delete exercise (Admin/Super Admin only)
 * @route   DELETE /api/v1/exercises/:id
 * @access  Private (Admin)
 */
const deleteExercise = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await exerciseService.deleteExercise(id);
  return ApiResponse.success(res, null, 'Exercise unpublished successfully');
});

/**
 * @desc    Bulk import exercises from Excel / JSON (Admin/Super Admin only)
 * @route   POST /api/v1/exercises/bulk
 * @access  Private (Admin)
 */
const bulkImportExercises = asyncHandler(async (req, res) => {
  const { exercises } = req.validated?.body || req.body || {};
  const result = await exerciseService.bulkImportExercises(exercises);
  return ApiResponse.success(res, result, 'Exercises bulk import completed');
});

/**
 * @desc    AI Smart Search: Semantic and colloquial exercise search
 * @route   GET /api/v1/exercises/smart-search
 * @route   POST /api/v1/exercises/smart-search
 * @access  Public
 */
const smartSearchExercises = asyncHandler(async (req, res) => {
  const vQuery = req.validated?.query || req.query || {};
  const vBody = req.validated?.body || req.body || {};
  const rawQuery = vQuery.q || vQuery.search || vBody.query || vBody.q || '';
  const query = typeof rawQuery === 'string' ? rawQuery : '';
  const limit = vQuery.limit || vBody.limit || 10;
  const filters = {
    primaryMuscle: vQuery.primaryMuscle || vBody.primaryMuscle,
    equipmentRequired: vQuery.equipmentRequired || vBody.equipmentRequired || vQuery.equipment || vBody.equipment,
    skillLevel: vQuery.skillLevel || vBody.skillLevel,
    movementPattern: vQuery.movementPattern || vBody.movementPattern,
    exerciseType: vQuery.exerciseType || vBody.exerciseType,
    mechanics: vQuery.mechanics || vBody.mechanics,
    force: vQuery.force || vBody.force,
  };
  const result = await exerciseService.smartSearchExercises(query, limit, filters);
  return ApiResponse.success(res, result, 'Smart search executed successfully');
});

/**
 * @desc    Discover a new exercise via Gemini AI and save it to the shared database
 * @route   POST /api/v1/exercises/discover
 * @access  Private (Authenticated)
 */
const discoverExercise = asyncHandler(async (req, res) => {
  const vQuery = req.validated?.query || req.query || {};
  const vBody = req.validated?.body || req.body || {};
  const rawQuery = vBody.query || vBody.name || vQuery.q || '';
  const query = typeof rawQuery === 'string' ? rawQuery : '';
  const result = await exerciseService.discoverAndSaveExercise(query);
  return ApiResponse.success(
    res,
    result,
    result.created ? 'Exercise added to database via AI' : 'Exercise found in database'
  );
});

/**
 * @desc    Get athlete's last performance for an exercise (ghost values)
 * @route   GET /api/v1/exercises/:id/last-performance
 * @access  Private
 */
const getLastPerformance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user?._id;
  const data = await workoutService.getExerciseLastPerformance(id, userId);
  return ApiResponse.success(res, data, 'Last exercise performance retrieved successfully');
});

const submitExerciseRequest = asyncHandler(async (req, res) => {
  const payload = req.validated?.body || req.body;
  const request = await exerciseRequestService.submitExerciseRequest(req.user._id, payload);
  return ApiResponse.created(res, { request }, 'Exercise request submitted and analyzed by AI for admin review.');
});

const listMyExerciseRequests = asyncHandler(async (req, res) => {
  const requests = await exerciseRequestService.listUserExerciseRequests(req.user._id);
  return ApiResponse.success(res, { requests }, 'Your exercise requests retrieved');
});

module.exports = {
  getExerciseMetadata,
  listExercises,
  listAdminExercises,
  smartSearchExercises,
  discoverExercise,
  getExerciseById,
  getLastPerformance,
  createExercise,
  updateExercise,
  deleteExercise,
  bulkImportExercises,
  addSubstitution,
  submitExerciseRequest,
  listMyExerciseRequests,
};
