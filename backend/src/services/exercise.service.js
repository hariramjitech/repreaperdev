const mongoose = require('mongoose');
const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const ApiError = require('../utils/ApiError');
const config = require('../config/env');
const cache = require('../utils/cache');
const { validateExerciseQuality } = require('../utils/exerciseQualityGate');
const { parsePagination } = require('../utils/pagination');
const geminiService = require('./gemini.service');
const {
  escapeRegex,
  normalizeEquipment,
  formatExercise,
  buildSearchTermConditions,
  buildMuscleFilterCondition,
  rankAndPaginateExercises,
} = require('./exercise/exerciseSearch.helper');
const {
  addSubstitution: addSubstitutionRecord,
  formatSubstitutionsForExercise,
} = require('./exercise/exerciseSubstitutions.helper');

async function invalidateExerciseCache() {
  await cache.delByPrefix('exercise:');
}

async function listExercises(query = {}, includeUnpublished = false) {
  const {
    search,
    movementPattern,
    equipmentRequired,
    primaryMuscle,
    skillLevel,
    laterality,
    exerciseType,
    mechanics,
    force,
  } = query;

  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 50,
    maxLimit: 500,
  });

  const cacheKey = `exercise:list:${includeUnpublished}:${JSON.stringify({
    search, movementPattern, equipmentRequired, primaryMuscle, skillLevel, laterality, exerciseType, mechanics, force, page: normalizedPage, limit: take,
  })}`;
  const cached = await cache.getJson(cacheKey);
  if (cached) return cached;

  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Exercise catalogue is currently unavailable. Please try again shortly.');
  }

  const filter = includeUnpublished ? {} : { isPublished: { $ne: false } };

  if (search) {
    const termConditions = buildSearchTermConditions(search);
    if (termConditions.length === 1) {
      filter.$and = termConditions;
    } else if (termConditions.length > 1) {
      const andCount = await ExerciseModel.countDocuments({ ...filter, $and: termConditions });
      if (andCount > 0) filter.$and = termConditions;
      else filter.$or = termConditions;
    }
  }

  if (movementPattern) filter.movementPattern = movementPattern;
  if (equipmentRequired) {
    const canonicalEquipment = normalizeEquipment(equipmentRequired);
    if (canonicalEquipment !== 'FULL_GYM') filter.equipmentRequired = canonicalEquipment;
  }
  if (primaryMuscle) {
    const muscleCondition = buildMuscleFilterCondition(primaryMuscle);
    if (muscleCondition?.$or) {
      filter.$and = [...(filter.$and || []), { $or: muscleCondition.$or }];
    } else if (muscleCondition?.primaryMuscle) {
      filter.primaryMuscle = muscleCondition.primaryMuscle;
    }
  }
  if (skillLevel) filter.skillLevel = skillLevel;
  if (laterality) filter.laterality = laterality;
  if (exerciseType) filter.exerciseType = exerciseType;
  if (mechanics) filter.mechanics = mechanics;
  if (force) filter.force = force;

  const catalogueEntry = includeUnpublished || await ExerciseModel.exists({ isPublished: { $ne: false } });
  if (!catalogueEntry) {
    throw ApiError.serviceUnavailable(
      'Exercise catalogue is currently empty. Please add exercises from the management console.'
    );
  }

  let result;
  if (search || primaryMuscle) {
    let matchQuery = ExerciseModel.find(filter);
    if (typeof matchQuery?.select === 'function') {
      matchQuery = matchQuery.select(
        'exerciseCode canonicalName name aliases movementPattern primaryMuscle secondaryMuscles targetMuscleGroups equipmentRequired equipment category skillLevel difficultyTier laterality exerciseType mechanics force instructions coachingCues contraindications imageDemoUrl videoDemoUrl thumbnailUrl isPublished createdAt updatedAt'
      );
    }
    if (typeof matchQuery?.limit === 'function') {
      matchQuery = matchQuery.limit(500);
    }
    const allMatches = await matchQuery.lean();
    result = rankAndPaginateExercises(allMatches, {
      search,
      primaryMuscle,
      skip,
      take,
      page: normalizedPage,
    });
  } else {
    const [exercises, total] = await Promise.all([
      ExerciseModel.find(filter).sort({ canonicalName: 1 }).skip(skip).limit(take).lean(),
      ExerciseModel.countDocuments(filter),
    ]);
    result = {
      exercises: exercises.map(formatExercise),
      pagination: {
        total,
        page: normalizedPage,
        limit: take,
        totalPages: Math.ceil(total / take),
        hasMore: skip + exercises.length < total,
      },
    };
  }

  await cache.setJson(cacheKey, result, config.CACHE_TTL_CATALOG_SECONDS);
  return result;
}

async function getExerciseById(id) {
  const cacheKey = `exercise:detail:${id}`;
  const cached = await cache.getJson(cacheKey);
  if (cached) return cached;

  const exercise = await ExerciseModel.findOne({
    _id: id,
    isPublished: { $ne: false },
  }).lean();
  if (!exercise) throw ApiError.notFound('Exercise not found');

  const allSubstitutions = await ExerciseSubstitutionModel.find({
    $or: [{ sourceExerciseId: id }, { targetExerciseId: id }],
  })
    .populate({
      path: 'sourceExerciseId',
      match: { isPublished: { $ne: false } },
      select: 'canonicalName primaryMuscle equipmentRequired skillLevel',
    })
    .populate({
      path: 'targetExerciseId',
      match: { isPublished: { $ne: false } },
      select: 'canonicalName primaryMuscle equipmentRequired skillLevel',
    })
    .lean();

  const result = {
    ...formatExercise(exercise),
    substitutions: formatSubstitutionsForExercise(id, allSubstitutions),
  };
  await cache.setJson(cacheKey, result, config.CACHE_TTL_CATALOG_SECONDS);
  return result;
}

async function createExercise(data) {
  if (data.equipmentRequired) data.equipmentRequired = normalizeEquipment(data.equipmentRequired);
  if (data.videoDemoUrl === '') data.videoDemoUrl = null;

  const existing = await ExerciseModel.findOne({
    canonicalName: { $regex: new RegExp(`^${escapeRegex(data.canonicalName)}$`, 'i') },
  });
  if (existing) throw ApiError.conflict('An exercise with this name already exists.');

  const qg = validateExerciseQuality(data);
  if (qg.warnings.length > 0) qg.warnings.forEach((w) => console.warn('[ExerciseQuality]', w));
  if (!qg.valid) throw ApiError.badRequest('Exercise quality gate failed: ' + qg.errors.join('; '));

  const exercise = await ExerciseModel.create(data);
  await invalidateExerciseCache();
  return exercise;
}

async function updateExercise(id, updates) {
  if (updates.equipmentRequired) updates.equipmentRequired = normalizeEquipment(updates.equipmentRequired);
  if (updates.videoDemoUrl === '') updates.videoDemoUrl = null;

  const exercise = await ExerciseModel.findById(id);
  if (!exercise) throw ApiError.notFound('Exercise not found');

  if (updates.canonicalName && updates.canonicalName !== exercise.canonicalName) {
    const existing = await ExerciseModel.findOne({
      canonicalName: { $regex: new RegExp(`^${escapeRegex(updates.canonicalName)}$`, 'i') },
      _id: { $ne: id },
    });
    if (existing) throw ApiError.conflict('An exercise with this name already exists.');
  }

  if (updates.isPublished === false && exercise.isPublished !== false) {
    await ensureExerciseNotInActiveRoutine(id);
  }

  Object.assign(exercise, updates);

  const qg = validateExerciseQuality(exercise);
  if (qg.warnings.length > 0) qg.warnings.forEach((w) => console.warn('[ExerciseQuality]', w));
  if (!qg.valid) throw ApiError.badRequest('Exercise quality gate failed: ' + qg.errors.join('; '));

  await exercise.save();
  await invalidateExerciseCache();
  return exercise;
}

async function addSubstitution(sourceExerciseId, data) {
  const result = await addSubstitutionRecord(sourceExerciseId, data);
  await invalidateExerciseCache();
  return result;
}

async function deleteExercise(id) {
  const exercise = await ExerciseModel.findById(id);
  if (!exercise) throw ApiError.notFound('Exercise not found');
  if (exercise.isPublished !== false) await ensureExerciseNotInActiveRoutine(id);
  exercise.isPublished = false;
  await exercise.save();
  await invalidateExerciseCache();
  return exercise;
}

async function ensureExerciseNotInActiveRoutine(exerciseId) {
  const exerciseObjectId = new mongoose.Types.ObjectId(exerciseId);
  const routine = await WorkoutRoutineModel.exists({
    isArchived: false,
    'schedule.exercises.exerciseId': { $in: [exerciseObjectId, exerciseObjectId.toString()] },
  });
  if (routine) {
    throw ApiError.conflict(
      'This exercise is used by an active routine. Replace it in affected routines before unpublishing it.'
    );
  }
}

async function bulkImportExercises(exercisesList) {
  if (!Array.isArray(exercisesList) || exercisesList.length === 0) {
    throw ApiError.badRequest('Expected a non-empty array of exercises');
  }

  let imported = 0;
  let skipped = 0;
  const errors = [];

  for (const item of exercisesList) {
    try {
      const canonicalName = (item.canonicalName || item.name || '').trim();
      if (!canonicalName) {
        skipped++;
        continue;
      }

      const existing = await ExerciseModel.findOne({
        canonicalName: { $regex: new RegExp(`^${escapeRegex(canonicalName)}$`, 'i') },
      });

      const payload = {
        canonicalName,
        aliases: Array.isArray(item.aliases) ? item.aliases : [],
        movementPattern: item.movementPattern || 'ISOLATION',
        primaryMuscle: (item.primaryMuscle || 'Full Body').trim(),
        secondaryMuscles: Array.isArray(item.secondaryMuscles) ? item.secondaryMuscles : [],
        equipmentRequired: normalizeEquipment(item.equipmentRequired || item.equipment || 'BARBELL'),
        skillLevel: item.skillLevel || 'BEGINNER',
        instructions: Array.isArray(item.instructions)
          ? item.instructions
          : typeof item.instructions === 'string'
            ? item.instructions.split('\n').filter(Boolean)
            : [],
        isPublished: item.isPublished !== false,
      };

      const qg = validateExerciseQuality(payload);
      if (qg.warnings.length > 0) qg.warnings.forEach((w) => console.warn('[BulkImport ExerciseQuality]', w));
      if (!qg.valid) {
        errors.push({ name: canonicalName, error: 'Quality gate: ' + qg.errors.join('; ') });
        skipped++;
        continue;
      }

      if (existing) {
        Object.assign(existing, payload);
        await existing.save();
        imported++;
      } else {
        await ExerciseModel.create(payload);
        imported++;
      }
    } catch (err) {
      errors.push({ name: item.canonicalName || item.name, error: err.message });
      skipped++;
    }
  }

  await invalidateExerciseCache();
  return { imported, skipped, total: exercisesList.length, errors };
}

async function smartSearchExercises(query, limit = 10) {
  if (typeof query !== 'string' || !query.trim()) {
    return { exercises: [], query: '', total: 0, interpretedBy: 'EMPTY' };
  }

  const cleanQuery = query.trim();
  const take = Math.min(50, Math.max(1, Number(limit) || 10));

  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Exercise catalogue is currently unavailable. Please try again shortly.');
  }

  const allExercises = await ExerciseModel.find({ isPublished: { $ne: false } })
    .select('canonicalName aliases primaryMuscle secondaryMuscles movementPattern equipmentRequired skillLevel instructions coachingCues contraindications imageDemoUrl videoDemoUrl')
    .lean();

  if (!allExercises || allExercises.length === 0) {
    return { exercises: [], query: cleanQuery, total: 0, interpretedBy: 'EMPTY_CATALOGUE' };
  }

  const aiResult = await geminiService.smartSearchExercises({
    query: cleanQuery,
    availableExercises: allExercises,
    limit: take,
  });

  const nameToDocMap = new Map(allExercises.map((ex) => [(ex.canonicalName || '').toLowerCase(), ex]));
  const selectedDocs = [];
  const addedIds = new Set();

  for (const match of aiResult?.matches || []) {
    const doc = nameToDocMap.get((match.canonicalName || '').toLowerCase());
    if (doc && !addedIds.has(String(doc._id))) {
      selectedDocs.push({
        ...formatExercise(doc),
        aiReason: match.reason || `Targeted match for "${cleanQuery}"`,
      });
      addedIds.add(String(doc._id));
    }
  }

  if (selectedDocs.length < take) {
    const heuristics = geminiService.fallbackHeuristicSearch(cleanQuery, allExercises, take);
    for (const h of heuristics) {
      const doc = nameToDocMap.get((h.canonicalName || '').toLowerCase());
      if (doc && !addedIds.has(String(doc._id))) {
        selectedDocs.push({
          ...formatExercise(doc),
          aiReason: h.reason || `Biomechanical match for "${cleanQuery}"`,
        });
        addedIds.add(String(doc._id));
        if (selectedDocs.length >= take) break;
      }
    }
  }

  return {
    exercises: selectedDocs,
    query: cleanQuery,
    total: selectedDocs.length,
    interpretedBy: aiResult?.interpretedBy || 'GEMINI_AI',
  };
}

async function discoverAndSaveExercise(query) {
  const cleanQuery = String(query || '').trim();
  if (cleanQuery.length < 2) {
    throw ApiError.badRequest('Please enter an exercise name (at least 2 characters).');
  }

  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Exercise database is currently unavailable.');
  }

  const exactRegex = new RegExp(`^${escapeRegex(cleanQuery)}$`, 'i');
  const existing = await ExerciseModel.findOne({
    $or: [{ canonicalName: exactRegex }, { aliases: exactRegex }],
    isPublished: { $ne: false },
  }).lean();
  if (existing) {
    return { exercise: formatExercise(existing), created: false, source: 'DATABASE' };
  }

  const generated = await geminiService.generateExerciseDefinition(cleanQuery);
  if (!generated) {
    throw ApiError.serviceUnavailable('AI exercise lookup is temporarily unavailable. Please try again in a moment.');
  }

  const canonicalRegex = new RegExp(`^${escapeRegex(generated.canonicalName)}$`, 'i');
  const existingCanonical = await ExerciseModel.findOne({
    $or: [{ canonicalName: canonicalRegex }, { aliases: canonicalRegex }],
  }).lean();
  if (existingCanonical) {
    if (existingCanonical.isPublished === false) {
      throw ApiError.notFound('This exercise is currently unavailable in the published catalogue.');
    }
    return { exercise: formatExercise(existingCanonical), created: false, source: 'DATABASE' };
  }

  const payload = {
    canonicalName: generated.canonicalName,
    aliases: generated.aliases,
    primaryMuscle: generated.primaryMuscle,
    secondaryMuscles: generated.secondaryMuscles,
    movementPattern: generated.movementPattern,
    equipmentRequired: generated.equipmentRequired,
    skillLevel: generated.skillLevel,
    coachingCues: generated.coachingCues,
    instructions: generated.instructions,
    isPublished: true,
  };

  const qg = validateExerciseQuality(payload);
  if (!qg.valid) {
    throw ApiError.badRequest(`Could not validate generated exercise: ${qg.errors.join(' ')}`);
  }

  try {
    const created = await ExerciseModel.create(payload);
    await invalidateExerciseCache();
    return {
      exercise: formatExercise(created.toObject ? created.toObject() : created),
      created: true,
      source: generated.source || 'GEMINI_AI',
    };
  } catch (err) {
    if (err?.code === 11000) {
      const raceExisting = await ExerciseModel.findOne({ canonicalName: canonicalRegex }).lean();
      if (raceExisting) {
        return { exercise: formatExercise(raceExisting), created: false, source: 'DATABASE' };
      }
    }
    throw err;
  }
}

module.exports = {
  listExercises,
  smartSearchExercises,
  discoverAndSaveExercise,
  getExerciseById,
  createExercise,
  updateExercise,
  deleteExercise,
  bulkImportExercises,
  addSubstitution,
};
