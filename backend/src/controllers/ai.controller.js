const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { ProfileModel } = require('../models/profile.model');
const {
  getReaperCoachAdvice,
  analyzeWorkoutSession,
  generateAiRoutine,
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
  const { goal, daysPerWeek, equipment, experience } = req.body;
  const routineMarkdown = await generateAiRoutine({
    goal,
    daysPerWeek: Number(daysPerWeek) || 4,
    equipment: Array.isArray(equipment) ? equipment : ['BARBELL', 'DUMBBELLS'],
    experience,
  });

  return ApiResponse.success(
    res,
    { routineMarkdown },
    'AI routine generated successfully'
  );
});

module.exports = {
  askReaperCoach,
  analyzeWorkout,
  generateRoutine,
};
