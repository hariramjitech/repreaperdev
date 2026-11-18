const mongoose = require('mongoose');
const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const ApiError = require('../utils/ApiError');

let substitutionsSeeded = false;

const exerciseSearchSynonyms = {
  chest: ['pectoralis', 'pecs', 'pectoral'],
  pec: ['chest', 'pectoralis', 'pectoral'],
  pecs: ['chest', 'pectoralis', 'pectoral'],
  pectoralis: ['chest', 'pecs'],
  back: ['latissimus', 'lats', 'rhomboids', 'trapezius'],
  lats: ['back', 'latissimus'],
  latissimus: ['back', 'lats'],
  legs: ['quadriceps', 'quads', 'hamstrings', 'glutes', 'calves'],
  quads: ['quadriceps'],
  quadriceps: ['quads'],
  glutes: ['gluteus'],
  glute: ['glutes', 'gluteus'],
  hamstrings: ['biceps femoris'],
  shoulders: ['deltoids', 'deltoid'],
  shoulder: ['deltoids', 'deltoid'],
  deltoids: ['shoulders'],
  biceps: ['bicep'],
  triceps: ['tricep'],
  abs: ['abdominals', 'rectus abdominis', 'core'],
  core: ['abs', 'abdominals'],
};

function normalizeMuscleGroup(muscle) {
  const normalized = muscle.toLowerCase().replace(/[^a-z]/g, '');
  if (/quadriceps|quads/.test(normalized)) return 'quadriceps';
  if (/glute/.test(normalized)) return 'glutes';
  if (/hamstring/.test(normalized)) return 'hamstrings';
  if (/calf|calves|gastrocnemius|soleus|tibialis/.test(normalized)) return 'calves';
  if (/deltoid|shoulder/.test(normalized)) return 'shoulders';
  if (/trapezius|traps|upperback/.test(normalized)) return 'upperback';
  if (/abdominal|oblique|core/.test(normalized)) return 'core';
  if (/bicep|tricep|forearm/.test(normalized)) return 'arms';
  return normalized;
}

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
    else category = 'OTHER';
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

async function ensureExerciseSubstitutionsSeeded() {
  if (mongoose.connection.readyState !== 1 || substitutionsSeeded) return;

  const exercises = await ExerciseModel.find({ isPublished: { $ne: false } })
    .select('canonicalName movementPattern primaryMuscle secondaryMuscles equipmentRequired')
    .lean();
  const exerciseIds = exercises.map((exercise) => exercise._id);
  const existingSources = new Set(
    (await ExerciseSubstitutionModel.distinct('sourceExerciseId', {
      sourceExerciseId: { $in: exerciseIds },
    })).map(String)
  );
  const substitutionOperations = [];

  for (const source of exercises) {
    if (existingSources.has(String(source._id))) continue;

    const sourceMuscles = new Set([
      source.primaryMuscle,
      ...(source.secondaryMuscles || []),
    ].map(normalizeMuscleGroup));
    const target = exercises
      .filter((candidate) =>
        String(candidate._id) !== String(source._id) &&
        candidate.movementPattern === source.movementPattern &&
        candidate.equipmentRequired !== source.equipmentRequired &&
        candidate.primaryMuscle &&
        sourceMuscles.has(normalizeMuscleGroup(candidate.primaryMuscle))
      )
      .sort((left, right) => {
        const leftMatch = normalizeMuscleGroup(left.primaryMuscle) === normalizeMuscleGroup(source.primaryMuscle);
        const rightMatch = normalizeMuscleGroup(right.primaryMuscle) === normalizeMuscleGroup(source.primaryMuscle);
        return Number(rightMatch) - Number(leftMatch) ||
          left.canonicalName.localeCompare(right.canonicalName);
      })[0];

    if (!target) continue;

    substitutionOperations.push({
      updateOne: {
        filter: {
          sourceExerciseId: source._id,
          targetExerciseId: target._id,
        },
        update: {
          $setOnInsert: {
            equivalenceType: 'DIRECT_EQUIVALENT',
            rationale: `Shares the ${source.movementPattern.toLowerCase().replaceAll('_', ' ')} pattern and a target muscle group. Adjust load for equipment and stability differences.`,
          },
        },
        upsert: true,
      },
    });
  }

  if (substitutionOperations.length > 0) {
    await ExerciseSubstitutionModel.bulkWrite(substitutionOperations, { ordered: false });
  }
  substitutionsSeeded = true;
}

/**
 * Lists published exercises with multi-criteria filtering, search, and pagination.
 */
async function listExercises(query = {}, includeUnpublished = false) {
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

  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Exercise catalogue is unavailable while the database is disconnected.');
  }

  const filter = includeUnpublished ? {} : { isPublished: { $ne: false } };

  if (search) {
    const searchableFields = [
      'canonicalName',
      'aliases',
      'movementPattern',
      'primaryMuscle',
      'secondaryMuscles',
      'instructions',
      'coachingCues',
      'contraindications',
    ];
    const searchTerms = search.trim().toLowerCase().split(/\s+/);
    filter.$and = searchTerms.map((term) => {
      const candidates = [term, ...(exerciseSearchSynonyms[term] || [])];
      return {
        $or: candidates.flatMap((candidate) =>
          searchableFields.map((field) => ({
            [field]: { $regex: escapeRegex(candidate), $options: 'i' },
          }))
        ),
      };
    });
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

  const catalogueEntry = includeUnpublished || await ExerciseModel.exists({ isPublished: { $ne: false } });
  if (!catalogueEntry) {
    throw ApiError.serviceUnavailable(
      'Exercise catalogue is empty. Run "npm run seed:catalogs" in the backend to import catalogue data.'
    );
  }

  const [exercises, total] = await Promise.all([
    ExerciseModel.find(filter)
      .sort({ canonicalName: 1 })
      .skip(skip)
      .limit(take)
      .lean(),
    ExerciseModel.countDocuments(filter),
  ]);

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
  const exercise = await ExerciseModel.findOne({
    _id: id,
    isPublished: { $ne: false },
  }).lean();
  if (!exercise) {
    throw ApiError.notFound('Exercise not found');
  }

  const substitutions = await ExerciseSubstitutionModel.find({
    $or: [{ sourceExerciseId: id }, { targetExerciseId: id }],
  })
    .populate({
      path: 'sourceExerciseId',
      match: { isPublished: { $ne: false } },
      select: 'canonicalName equipmentRequired skillLevel primaryMuscle',
    })
    .populate({
      path: 'targetExerciseId',
      match: { isPublished: { $ne: false } },
      select: 'canonicalName equipmentRequired skillLevel primaryMuscle',
    })
    .lean();

  return {
    ...exercise,
    substitutions: substitutions
      .map((substitution) => {
        const isOutgoing = String(substitution.sourceExerciseId?._id || substitution.sourceExerciseId) === String(id);
        const relatedExercise = isOutgoing ? substitution.targetExerciseId : substitution.sourceExerciseId;

        if (!relatedExercise) return null;

        return {
          _id: substitution._id,
          equivalenceType: substitution.equivalenceType,
          rationale: substitution.rationale,
          direction: isOutgoing ? 'OUTGOING' : 'INCOMING',
          targetExercise: isOutgoing ? relatedExercise : undefined,
          sourceExercise: isOutgoing ? undefined : relatedExercise,
        };
      })
      .filter(Boolean),
  };
}

/**
 * Admin: creates a new exercise.
 */
async function createExercise(data) {
  if (data.equipmentRequired === 'DUMBBELL') data.equipmentRequired = 'DUMBBELLS';
  if (data.equipmentRequired === 'CABLE') data.equipmentRequired = 'CABLES';
  if (data.equipmentRequired === 'MACHINE') data.equipmentRequired = 'MACHINES';
  if (data.videoDemoUrl === '') data.videoDemoUrl = null;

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
  if (updates.equipmentRequired === 'DUMBBELL') updates.equipmentRequired = 'DUMBBELLS';
  if (updates.equipmentRequired === 'CABLE') updates.equipmentRequired = 'CABLES';
  if (updates.equipmentRequired === 'MACHINE') updates.equipmentRequired = 'MACHINES';
  if (updates.videoDemoUrl === '') updates.videoDemoUrl = null;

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

  if (updates.isPublished === false && exercise.isPublished !== false) {
    await ensureExerciseNotInActiveRoutine(id);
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

/**
 * Admin: deletes an exercise by ID.
 */
async function deleteExercise(id) {
  const exercise = await ExerciseModel.findById(id);
  if (!exercise) throw ApiError.notFound('Exercise not found');
  if (exercise.isPublished !== false) await ensureExerciseNotInActiveRoutine(id);
  exercise.isPublished = false;
  await exercise.save();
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

/**
 * Admin: bulk import exercises from array/spreadsheet.
 */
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
        equipmentRequired: item.equipmentRequired || item.equipment || 'BARBELL',
        skillLevel: item.skillLevel || 'BEGINNER',
        instructions: Array.isArray(item.instructions)
          ? item.instructions
          : typeof item.instructions === 'string'
          ? item.instructions.split('\n').filter(Boolean)
          : [],
        isPublished: item.isPublished !== false,
      };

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

  return { imported, skipped, total: exercisesList.length, errors };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  ensureExerciseSubstitutionsSeeded,
  listExercises,
  getExerciseById,
  createExercise,
  updateExercise,
  deleteExercise,
  bulkImportExercises,
  addSubstitution,
};
