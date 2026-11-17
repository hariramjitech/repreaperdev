const mongoose = require('mongoose');
const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const exercisesSeedData = require('../seeds/exercises.seed.data');
const ApiError = require('../utils/ApiError');

function formatExercise(e) {
  if (!e) return e;
  const canonical = e.canonicalName || e.name || 'Unnamed Exercise';
  const equip = e.equipmentRequired || e.equipment || 'BARBELL';

  // Compute category for UI filter compatibility
  let category = e.category;
  if (!category) {
    const muscle = (e.primaryMuscle || '').toUpperCase();
    const pattern = (e.movementPattern || '').toUpperCase();
    if (muscle.includes('CHEST') || pattern === 'PUSH_HORIZONTAL') category = 'CHEST';
    else if (muscle.includes('LAT') || muscle.includes('BACK') || pattern === 'PULL_HORIZONTAL' || pattern === 'PULL_VERTICAL') category = 'BACK';
    else if (muscle.includes('QUAD') || muscle.includes('HAMSTRING') || muscle.includes('GLUTE') || muscle.includes('CALF') || pattern === 'SQUAT' || pattern === 'HINGE') category = 'LEGS';
    else if (muscle.includes('DELTOID') || muscle.includes('SHOULDER') || pattern === 'PUSH_VERTICAL') category = 'SHOULDERS';
    else if (muscle.includes('BICEP') || muscle.includes('TRICEP') || muscle.includes('FOREARM') || muscle.includes('ARM') || (pattern === 'ISOLATION' && (muscle.includes('BICEPS') || muscle.includes('TRICEPS')))) category = 'ARMS';
    else if (muscle.includes('AB') || muscle.includes('CORE') || muscle.includes('OBLIQUE') || pattern === 'CORE') category = 'CORE';
    else category = 'LEGS'; // default compound fallback
  }

  const targetMuscles = e.targetMuscleGroups && e.targetMuscleGroups.length > 0
    ? e.targetMuscleGroups
    : [e.primaryMuscle, ...(e.secondaryMuscles || [])].filter(Boolean);

  return {
    ...e,
    name: canonical,
    canonicalName: canonical,
    equipment: equip,
    equipmentRequired: equip,
    category,
    targetMuscleGroups: targetMuscles,
  };
}

/**
 * Ensures the exercise catalogue is seeded in MongoDB
 */
async function ensureExercisesSeeded() {
  try {
    if (mongoose.connection.readyState !== 1) return;
    const count = await ExerciseModel.countDocuments({});
    if (count === 0 && Array.isArray(exercisesSeedData) && exercisesSeedData.length > 0) {
      console.log('🌱 [Exercise Service] Seeding exercise catalogue on first run...');
      await ExerciseModel.insertMany(exercisesSeedData, { ordered: false });
    }
  } catch (err) {
    console.warn('[Exercise Service] Exercise auto-seed note:', err.message);
  }
}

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

  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(500, Math.max(1, Number(limit)));

  // Fast offline / in-memory fallback if MongoDB connection is not active
  if (mongoose.connection.readyState !== 1) {
    let list = exercisesSeedData.map((e, idx) => ({
      _id: `seed-ex-${idx + 1}`,
      ...e,
    }));
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.canonicalName.toLowerCase().includes(s) ||
          (e.aliases && e.aliases.some((a) => a.toLowerCase().includes(s)))
      );
    }
    if (movementPattern) {
      list = list.filter((e) => e.movementPattern === movementPattern);
    }
    if (equipmentRequired) {
      list = list.filter((e) => e.equipmentRequired === equipmentRequired);
    }
    const total = list.length;
    const paginated = list.slice(skip, skip + take);
    return {
      exercises: paginated.map(formatExercise),
      pagination: {
        total,
        page: Number(page),
        limit: take,
        totalPages: Math.ceil(total / take) || 1,
      },
    };
  }

  await ensureExercisesSeeded();

  const filter = { isPublished: { $ne: false } };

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

  let [exercises, total] = await Promise.all([
    ExerciseModel.find(filter)
      .sort({ canonicalName: 1 })
      .skip(skip)
      .limit(take)
      .lean(),
    ExerciseModel.countDocuments(filter),
  ]);

  // Fallback to in-memory curated catalogue if database collection is empty
  if ((!exercises || exercises.length === 0) && exercisesSeedData.length > 0) {
    exercises = exercisesSeedData.slice(0, take).map((e, idx) => ({
      _id: `seed-ex-${idx + 1}`,
      ...e,
    }));
    total = exercisesSeedData.length;
  }

  return {
    exercises: exercises.map(formatExercise),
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
