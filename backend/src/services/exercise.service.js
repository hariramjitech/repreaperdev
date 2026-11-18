const mongoose = require('mongoose');
const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const ApiError = require('../utils/ApiError');
const { validateExerciseQuality } = require('../utils/exerciseQualityGate');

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

// Issue #17: canonical equipment normalization map
const EQUIPMENT_CANONICAL_MAP = {
  DUMBBELL: 'DUMBBELLS',
  CABLE: 'CABLES',
  MACHINE: 'MACHINES',
  BAND: 'RESISTANCE_BANDS',
  BANDS: 'RESISTANCE_BANDS',
  KETTLEBELLS: 'KETTLEBELL',
  PULL_UP: 'PULL_UP_BAR',
  PULLUP: 'PULL_UP_BAR',
  GYM: 'FULL_GYM',
  ALL: 'FULL_GYM',
};

// When filtering by FULL_GYM, skip equipment filter to match all exercises
const FULL_GYM_INCLUDES_ALL = true;

function normalizeEquipment(equipment) {
  if (!equipment) return equipment;
  return EQUIPMENT_CANONICAL_MAP[equipment.toUpperCase()] || equipment;
}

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

  // Issue #10: compute anatomicalRegions from ALL muscles (primary + secondary)
  const allMuscles = [e.primaryMuscle, ...(e.secondaryMuscles || [])].filter(Boolean);
  const regionMap = {
    chest: 'CHEST', pec: 'CHEST', pectoralis: 'CHEST',
    lat: 'BACK', back: 'BACK', rhomboid: 'BACK', trapezius: 'BACK',
    quad: 'LEGS', glute: 'LEGS', hamstring: 'LEGS', calf: 'LEGS',
    deltoid: 'SHOULDERS', shoulder: 'SHOULDERS',
    bicep: 'ARMS', tricep: 'ARMS', forearm: 'ARMS',
    ab: 'CORE', core: 'CORE', oblique: 'CORE',
  };
  const anatomicalRegions = [...new Set(allMuscles.map((m) => {
    const lower = m.toLowerCase();
    for (const [key, region] of Object.entries(regionMap)) {
      if (lower.includes(key)) return region;
    }
    return 'OTHER';
  }))];

  return {
    ...e,
    name: canonical,
    canonicalName: canonical,
    equipment: equip,
    equipmentRequired: equip,
    category,
    anatomicalRegions,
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
    throw ApiError.serviceUnavailable('Exercise catalogue is currently unavailable. Please try again shortly.');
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
    const canonicalEquipment = normalizeEquipment(equipmentRequired);
    // FULL_GYM matches all exercises — skip the filter
    if (!(FULL_GYM_INCLUDES_ALL && canonicalEquipment === 'FULL_GYM')) {
      filter.equipmentRequired = canonicalEquipment;
    }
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
      'Exercise catalogue is currently empty. Please add exercises from the management console.'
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

  const outgoing = [];
  const incoming = [];

  for (const substitution of allSubstitutions) {
    const isOutgoing =
      String(substitution.sourceExerciseId?._id || substitution.sourceExerciseId) === String(id);
    const base = {
      _id: substitution._id,
      equivalenceType: substitution.equivalenceType,
      rationale: substitution.rationale,
      adjustmentNotes: substitution.adjustmentNotes,
      equipmentLimitation: substitution.equipmentLimitation,
      suitabilityNotes: substitution.suitabilityNotes,
      sourceExercise: substitution.sourceExerciseId,
      targetExercise: substitution.targetExerciseId,
    };

    if (isOutgoing) {
      if (substitution.targetExerciseId) outgoing.push(base);
    } else {
      if (substitution.sourceExerciseId) incoming.push(base);
    }
  }

  return {
    ...exercise,
    substitutions: { outgoing, incoming },
  };
}

/**
 * Admin: creates a new exercise.
 *
 * Canonical filter contract (also used by listExercises):
 *   - search:            full-text substring search across name, aliases, muscles, instructions
 *   - movementPattern:   exact enum match (SQUAT, HINGE, PUSH_HORIZONTAL, …)
 *   - equipmentRequired: exact enum after canonical normalisation; FULL_GYM skips the filter
 *   - primaryMuscle:     case-insensitive substring match
 *   - skillLevel:        exact enum match (BEGINNER, INTERMEDIATE, ADVANCED)
 *
 * @note Aliases must be TRUE synonyms (identical exercise, different name only).
 *   Materially different variations (grip, stance, equipment) should be separate
 *   Exercise records linked via ExerciseSubstitution with the appropriate equivalenceType.
 */
async function createExercise(data) {
  if (data.equipmentRequired) data.equipmentRequired = normalizeEquipment(data.equipmentRequired);
  if (data.videoDemoUrl === '') data.videoDemoUrl = null;

  const existing = await ExerciseModel.findOne({
    canonicalName: { $regex: new RegExp(`^${escapeRegex(data.canonicalName)}$`, 'i') },
  });

  if (existing) {
    throw ApiError.conflict('An exercise with this name already exists.');
  }

  // Issue #23: quality gate
  const qg = validateExerciseQuality(data);
  if (qg.warnings.length > 0) {
    qg.warnings.forEach((w) => console.warn('[ExerciseQuality]', w));
  }
  if (!qg.valid) {
    throw ApiError.badRequest('Exercise quality gate failed: ' + qg.errors.join('; '));
  }

  const exercise = await ExerciseModel.create(data);
  return exercise;
}

/**
 * Admin: updates an existing exercise.
 *
 * @note See createExercise for the canonical filter contract and alias semantics.
 */
async function updateExercise(id, updates) {
  if (updates.equipmentRequired) updates.equipmentRequired = normalizeEquipment(updates.equipmentRequired);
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

  // Issue #23: quality gate on the merged document
  const qg = validateExerciseQuality(exercise);
  if (qg.warnings.length > 0) {
    qg.warnings.forEach((w) => console.warn('[ExerciseQuality]', w));
  }
  if (!qg.valid) {
    throw ApiError.badRequest('Exercise quality gate failed: ' + qg.errors.join('; '));
  }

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
      ...(data.adjustmentNotes !== undefined && { adjustmentNotes: data.adjustmentNotes }),
      ...(data.equipmentLimitation !== undefined && { equipmentLimitation: data.equipmentLimitation }),
      ...(data.suitabilityNotes !== undefined && { suitabilityNotes: data.suitabilityNotes }),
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
        equipmentRequired: normalizeEquipment(item.equipmentRequired || item.equipment || 'BARBELL'),
        skillLevel: item.skillLevel || 'BEGINNER',
        instructions: Array.isArray(item.instructions)
          ? item.instructions
          : typeof item.instructions === 'string'
          ? item.instructions.split('\n').filter(Boolean)
          : [],
        isPublished: item.isPublished !== false,
      };

      // Issue #18 / #19: log alias quality warnings for bulk imports
      const qg = validateExerciseQuality(payload);
      if (qg.warnings.length > 0) {
        qg.warnings.forEach((w) => console.warn('[BulkImport ExerciseQuality]', w));
      }
      // Bulk import skips quality errors (logs them instead of throwing) to allow partial imports
      if (!qg.valid) {
        qg.errors.forEach((e) => console.warn('[BulkImport QualityGate ERROR — skipped]', e));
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
