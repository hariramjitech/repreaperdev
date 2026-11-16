const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const ApiError = require('../utils/ApiError');

/**
 * Lists published exercises with multi-criteria filtering, search, and pagination.
 */
async function listExercises(query = {}) {
  const {
    search,
    movementPattern,
    equipmentRequired,
    primaryMuscle,
    skillLevel,
    page = 1,
    limit = 50,
  } = query;

  const filter = { isPublished: true };

  if (search) {
    filter.$or = [
      { canonicalName: { $regex: escapeRegex(search), $options: 'i' } },
      { aliases: { $regex: escapeRegex(search), $options: 'i' } },
    ];
  }

  if (movementPattern) {
    filter.movementPattern = movementPattern;
  }

  if (equipmentRequired) {
    filter.equipmentRequired = equipmentRequired;
  }

  if (primaryMuscle) {
    filter.primaryMuscle = { $regex: escapeRegex(primaryMuscle), $options: 'i' };
  }

  if (skillLevel) {
    filter.skillLevel = skillLevel;
  }

  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(100, Math.max(1, Number(limit)));

  const [exercises, total] = await Promise.all([
    ExerciseModel.find(filter)
      .sort({ canonicalName: 1 })
      .skip(skip)
      .limit(take)
      .lean(),
    ExerciseModel.countDocuments(filter),
  ]);

  return {
    exercises,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + exercises.length < total,
    },
  };
}

/**
 * Retrieves a single exercise by ID and bundles its registered substitutions.
 */
async function getExerciseById(id) {
  const exercise = await ExerciseModel.findById(id).lean();
  if (!exercise) {
    throw ApiError.notFound('Exercise not found');
  }

  // Find all substitutions where this exercise is either source or target
  const substitutions = await ExerciseSubstitutionModel.find({ sourceExerciseId: id })
    .populate('targetExerciseId', 'canonicalName equipmentRequired skillLevel primaryMuscle')
    .lean();

  return {
    ...exercise,
    substitutions: substitutions.map((s) => ({
      _id: s._id,
      equivalenceType: s.equivalenceType,
      rationale: s.rationale,
      targetExercise: s.targetExerciseId,
    })),
  };
}

/**
 * Admin: creates a new exercise.
 */
async function createExercise(data) {
  const existing = await ExerciseModel.findOne({
    canonicalName: { $regex: new RegExp(`^${escapeRegex(data.canonicalName)}$`, 'i') },
  });

  if (existing) {
    throw ApiError.conflict('An exercise with this name already exists.');
  }

  const exercise = await ExerciseModel.create(data);
  return exercise;
}

/**
 * Admin: updates an existing exercise.
 */
async function updateExercise(id, updates) {
  const exercise = await ExerciseModel.findById(id);
  if (!exercise) {
    throw ApiError.notFound('Exercise not found');
  }

  if (updates.canonicalName && updates.canonicalName !== exercise.canonicalName) {
    const existing = await ExerciseModel.findOne({
      canonicalName: { $regex: new RegExp(`^${escapeRegex(updates.canonicalName)}$`, 'i') },
      _id: { $ne: id },
    });
    if (existing) {
      throw ApiError.conflict('An exercise with this name already exists.');
    }
  }

  Object.assign(exercise, updates);
  await exercise.save();
  return exercise;
}

/**
 * Adds a substitution link between two exercises.
 */
async function addSubstitution(sourceExerciseId, data) {
  const [source, target] = await Promise.all([
    ExerciseModel.findById(sourceExerciseId),
    ExerciseModel.findById(data.targetExerciseId),
  ]);

  if (!source) throw ApiError.notFound('Source exercise not found');
  if (!target) throw ApiError.notFound('Target exercise not found');

  if (sourceExerciseId.toString() === data.targetExerciseId.toString()) {
    throw ApiError.badRequest('An exercise cannot be a substitution for itself.');
  }

  const substitution = await ExerciseSubstitutionModel.findOneAndUpdate(
    { sourceExerciseId, targetExerciseId: data.targetExerciseId },
    {
      equivalenceType: data.equivalenceType,
      rationale: data.rationale,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return substitution;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  listExercises,
  getExerciseById,
  createExercise,
  updateExercise,
  addSubstitution,
};
