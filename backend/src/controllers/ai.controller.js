const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { ProfileModel } = require('../models/profile.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const routineService = require('../services/routine.service');
const {
  getReaperCoachAdvice,
  analyzeWorkoutSession,
} = require('../services/gemini.service');

const askReaperCoach = asyncHandler(async (req, res) => {
  const { message } = req.validated?.body || req.body || {};
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    throw ApiError.badRequest('A question or message is required for the Reaper AI Coach');
  }

  const profile = await ProfileModel.findOne({ userId: req.user._id }).lean();
  const reply = await getReaperCoachAdvice({
    message: message.trim(),
    profile: profile || {},
  });

  return ApiResponse.success(
    res,
    {
      reply,
      coach: 'The Grim Reaper',
      title: 'Harbinger of Iron',
    },
    'Counsel delivered from the Crucible'
  );
});

const analyzeWorkout = asyncHandler(async (req, res) => {
  const { session, workoutId, forceRefresh } = req.validated?.body || req.body || {};
  if (!session && !workoutId) {
    throw ApiError.badRequest('Session payload or workoutId is required for workout analysis');
  }

  let targetWorkout = null;
  const resolvedWorkoutId = workoutId || session?._id || session?.id;
  if (resolvedWorkoutId && /^[0-9a-fA-F]{24}$/.test(String(resolvedWorkoutId))) {
    targetWorkout = await WorkoutSessionModel.findOne({
      _id: resolvedWorkoutId,
      userId: req.user._id,
    });
    if (targetWorkout?.aiVerdict && !forceRefresh) {
      return ApiResponse.success(
        res,
        { verdict: targetWorkout.aiVerdict, cached: true },
        'Reaper verdict delivered'
      );
    }
  }

  const sessionInput = session || (targetWorkout?.toObject ? targetWorkout.toObject() : targetWorkout);
  if (!sessionInput) {
    throw ApiError.notFound('Workout session not found');
  }

  const profile = await ProfileModel.findOne({ userId: req.user._id }).lean();
  const verdict = await analyzeWorkoutSession({
    session: sessionInput,
    profile: profile || {},
  });

  if (targetWorkout && verdict) {
    targetWorkout.aiVerdict = verdict;
    await targetWorkout.save().catch(() => {});
  }

  return ApiResponse.success(
    res,
    { verdict, cached: false },
    'Reaper verdict delivered'
  );
});

const generateRoutine = asyncHandler(async (req, res) => {
  const draft = await routineService.generateAiRoutineDraft(
    req.user._id,
    req.validated?.body || req.body || {}
  );

  return ApiResponse.success(
    res,
    { draft },
    'Routine draft generated. Save it to add it to your routines.'
  );
});

module.exports = {
  askReaperCoach,
  analyzeWorkout,
  generateRoutine,
};
