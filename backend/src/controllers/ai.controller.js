const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { ProfileModel } = require('../models/profile.model');
const routineService = require('../services/routine.service');
const {
  getReaperCoachAdvice,
  analyzeWorkoutSession,
} = require('../services/gemini.service');

const askReaperCoach = asyncHandler(async (req, res) => {
  const { message } = req.body;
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
  const { session } = req.body;
  if (!session) {
    throw ApiError.badRequest('Session payload is required for workout analysis');
  }

  const profile = await ProfileModel.findOne({ userId: req.user._id }).lean();
  const verdict = await analyzeWorkoutSession({ session, profile: profile || {} });

  return ApiResponse.success(
    res,
    { verdict },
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
