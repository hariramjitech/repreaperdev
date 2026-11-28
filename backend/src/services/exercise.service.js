const mongoose = require('mongoose');
const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const ApiError = require('../utils/ApiError');
const { validateExerciseQuality } = require('../utils/exerciseQualityGate');
const geminiService = require('./gemini.service');

let substitutionsSeeded = false;

const STOP_WORDS = new Set([
  'and', 'or', 'with', 'for', 'the', 'a', 'an', 'to', 'in', 'on', 'at', 'of', 'by',
  'tight', 'sore', 'pump', 'burn', 'stiff', 'hurts', 'workout', 'workouts',
  'exercise', 'exercises', 'movement', 'movements', 'day', 'routine', 'training',
  'session', 'good', 'best', 'heavy', 'light',
]);

const exerciseSearchSynonyms = {
  // Triceps & shorthand
  tri: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip', 'close grip'],
  tris: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip'],
  trice: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip'],
  tricep: ['triceps', 'pushdown', 'skull crusher'],
  triceps: ['tricep', 'pushdown', 'dip'],

  // Biceps & shorthand
  bi: ['bicep', 'biceps', 'curl', 'chin-up', 'hammer'],
  bis: ['bicep', 'biceps', 'curl', 'chin-up', 'hammer'],
  bice: ['bicep', 'biceps', 'curl', 'chin-up', 'preacher'],
  bicep: ['biceps', 'curl', 'preacher', 'hammer'],
  biceps: ['bicep', 'curl'],

  // Chest & shorthand
  chest: ['pectoralis', 'pecs', 'pectoral', 'bench', 'fly', 'press', 'push-up', 'dip'],
  pec: ['chest', 'pectoralis', 'pectoral', 'bench', 'fly'],
  pecs: ['chest', 'pectoralis', 'pectoral', 'bench', 'fly'],
  pectoralis: ['chest', 'pecs', 'bench'],

  // Back & Lats
  back: ['latissimus', 'lats', 'rhomboids', 'trapezius', 'row', 'pull', 'deadlift'],
  lat: ['back', 'latissimus', 'pulldown', 'pull-up'],
  lats: ['back', 'latissimus', 'pulldown', 'pull-up', 'row'],
  latissimus: ['back', 'lats'],
  traps: ['trapezius', 'shrug', 'upper back'],
  trapezius: ['traps', 'shrug'],

  // Legs & Lower Body
  legs: ['quadriceps', 'quads', 'hamstrings', 'glutes', 'calves', 'squat', 'leg press'],
  quad: ['quadriceps', 'quads', 'squat', 'leg extension', 'lunge'],
  quads: ['quadriceps', 'squat', 'leg extension', 'lunge', 'leg press'],
  quadriceps: ['quads', 'squat'],
  glute: ['glutes', 'gluteus', 'hip thrust', 'deadlift', 'squat'],
  glutes: ['gluteus', 'glute', 'hip thrust', 'bridge'],
  ham: ['hamstrings', 'biceps femoris', 'rdl', 'deadlift', 'leg curl'],
  hams: ['hamstrings', 'biceps femoris', 'leg curl', 'rdl'],
  hamstring: ['hamstrings', 'biceps femoris', 'leg curl', 'rdl'],
  hamstrings: ['biceps femoris', 'leg curl', 'rdl', 'good morning'],
  calves: ['calf', 'gastrocnemius', 'soleus', 'calf raise'],
  calf: ['calves', 'gastrocnemius', 'soleus', 'calf raise'],

  // Shoulders & Delts
  shoulder: ['deltoids', 'deltoid', 'delts', 'overhead press', 'lateral raise'],
  shoulders: ['deltoids', 'deltoid', 'delts', 'overhead press', 'lateral raise'],
  delt: ['deltoids', 'deltoid', 'shoulders', 'lateral raise', 'face pull'],
  delts: ['deltoids', 'deltoid', 'shoulders', 'lateral raise', 'face pull'],
  deltoids: ['shoulders', 'delts'],

  // Core & Abs
  ab: ['abs', 'abdominals', 'core', 'plank', 'crunch'],
  abs: ['abdominals', 'rectus abdominis', 'core', 'plank', 'crunch', 'leg raise'],
  core: ['abs', 'abdominals', 'plank'],

  // Common Typos & Vernacular
  sqaut: ['squat'],
  sqauts: ['squat'],
  benc: ['bench', 'bench press'],
  deadtlift: ['deadlift'],
  rdl: ['romanian deadlift'],
  ohp: ['overhead press'],
  pullup: ['pull up', 'pull-up'],
  chinup: ['chin up', 'chin-up'],
  pushup: ['push up', 'push-up'],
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
    const rawTerms = search.trim().toLowerCase().split(/[\s,+/&]+/);
    const nonStopTerms = rawTerms.filter((term) => term.length > 0 && !STOP_WORDS.has(term));
    const searchTerms = nonStopTerms.length > 0 ? nonStopTerms : rawTerms.filter((t) => t.length > 0);

    const termConditions = searchTerms.map((term) => {
      const candidates = [term, ...(exerciseSearchSynonyms[term] || [])];
      return {
        $or: candidates.flatMap((candidate) =>
          searchableFields.map((field) => ({
            [field]: { $regex: escapeRegex(candidate), $options: 'i' },
          }))
        ),
      };
    });

    if (termConditions.length === 1) {
      filter.$and = termConditions;
    } else if (termConditions.length > 1) {
      // First try strict $and. If that finds no matches (e.g. for split combinations like "bice and back"),
      // fallback to $or so lifters receive matches for all requested target areas.
      const andFilter = { ...filter, $and: termConditions };
      const andCount = await ExerciseModel.countDocuments(andFilter);
      if (andCount > 0) {
        filter.$and = termConditions;
      } else {
        filter.$or = termConditions;
      }
    }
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

  // Relevance + beginner-friendly ranking when searching or filtering by muscle
  if (search || primaryMuscle) {
    const allMatches = await ExerciseModel.find(filter).lean();
    const qTerms = search
      ? search.trim().toLowerCase().split(/[\s,+/&]+/).filter((t) => t.length > 0 && !STOP_WORDS.has(t))
      : [];
    const pmTerm = primaryMuscle ? primaryMuscle.trim().toLowerCase() : '';

    const scored = allMatches.map((ex) => {
      let score = 0;
      const nameLower = (ex.canonicalName || '').toLowerCase();
      const aliasesLower = (ex.aliases || []).map((a) => a.toLowerCase());
      const primaryLower = (ex.primaryMuscle || '').toLowerCase();

      if (pmTerm && primaryLower.includes(pmTerm)) {
        score += 45;
      }

      for (const term of qTerms) {
        const candidates = [term, ...(exerciseSearchSynonyms[term] || [])];
        if (candidates.some((c) => nameLower.includes(c))) score += 50;
        if (candidates.some((c) => aliasesLower.some((a) => a.includes(c)))) score += 40;
        if (candidates.some((c) => primaryLower.includes(c))) score += 35;
      }

      if (ex.skillLevel === 'BEGINNER') score += 15;
      else if (ex.skillLevel === 'INTERMEDIATE') score += 5;

      // Demote specialized/tempo/numeric-prefix variations unless explicitly searched
      if (!search || !/^\d/.test(search.trim())) {
        if (/^(\d|1\.5|45-degree|pause|tempo)/i.test(nameLower)) {
          score -= 20;
        }
      }

      return { ex, score };
    });

    scored.sort((a, b) => b.score - a.score || (a.ex.canonicalName || '').localeCompare(b.ex.canonicalName || ''));
    const total = scored.length;
    const paged = scored.slice(skip, skip + take).map((item) => formatExercise(item.ex));

    return {
      exercises: paged,
      pagination: {
        total,
        page: Number(page),
        limit: take,
        totalPages: Math.ceil(total / take),
        hasMore: skip + paged.length < total,
      },
    };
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

  const combinedSubstitutions = [
    ...outgoing.map((entry) => ({ ...entry, direction: 'OUTGOING' })),
    ...incoming.map((entry) => ({ ...entry, direction: 'INCOMING' })),
  ];
  combinedSubstitutions.outgoing = outgoing;
  combinedSubstitutions.incoming = incoming;

  return {
    ...exercise,
    substitutions: combinedSubstitutions,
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

/**
 * Smart AI Search: Combines Gemini 3.1 Flash with offline heuristic ranking
 * to interpret lifter intent, symptoms, slang, and split pairings.
 */
async function smartSearchExercises(query, limit = 10) {
  if (!query || !query.trim()) {
    return { exercises: [], query: '', total: 0, interpretedBy: 'EMPTY' };
  }

  const cleanQuery = query.trim();
  const take = Math.min(50, Math.max(1, Number(limit) || 10));

  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Exercise catalogue is currently unavailable. Please try again shortly.');
  }

  // Fetch published catalogue
  const allExercises = await ExerciseModel.find({ isPublished: { $ne: false } })
    .select('canonicalName aliases primaryMuscle secondaryMuscles movementPattern equipmentRequired instructions coachingCues contraindications')
    .lean();

  if (!allExercises || allExercises.length === 0) {
    return { exercises: [], query: cleanQuery, total: 0, interpretedBy: 'EMPTY_CATALOGUE' };
  }

  // Call Gemini service for semantic understanding
  const aiResult = await geminiService.smartSearchExercises({
    query: cleanQuery,
    availableExercises: allExercises,
    limit: take,
  });

  const nameToDocMap = new Map();
  for (const ex of allExercises) {
    nameToDocMap.set((ex.canonicalName || '').toLowerCase(), ex);
  }

  const matches = aiResult?.matches || [];
  const selectedDocs = [];
  const addedIds = new Set();

  for (const match of matches) {
    const doc = nameToDocMap.get((match.canonicalName || '').toLowerCase());
    if (doc && !addedIds.has(String(doc._id))) {
      selectedDocs.push({
        ...formatExercise(doc),
        aiReason: match.reason || `Targeted match for "${cleanQuery}"`,
      });
      addedIds.add(String(doc._id));
    }
  }

  // If we need more items to satisfy limit, supplement with heuristic scoring
  if (selectedDocs.length < take) {
    const candidateNames = allExercises.map((e) => e.canonicalName);
    const heuristics = geminiService.fallbackHeuristicSearch(cleanQuery, candidateNames, take);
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

/**
 * Discovers a missing exercise using Gemini AI and saves it to MongoDB
 * so every athlete in the platform can immediately search and train with it.
 */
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
    return {
      exercise: formatExercise(existing),
      created: false,
      source: 'DATABASE',
    };
  }

  const generated = await geminiService.generateExerciseDefinition(cleanQuery);
  if (!generated) {
    throw ApiError.serviceUnavailable(
      'AI exercise lookup is temporarily unavailable. Please try again in a moment.'
    );
  }

  const canonicalRegex = new RegExp(`^${escapeRegex(generated.canonicalName)}$`, 'i');
  const existingCanonical = await ExerciseModel.findOne({
    $or: [{ canonicalName: canonicalRegex }, { aliases: canonicalRegex }],
  }).lean();

  if (existingCanonical) {
    return {
      exercise: formatExercise(existingCanonical),
      created: false,
      source: 'DATABASE',
    };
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

  const created = await ExerciseModel.create(payload);
  return {
    exercise: formatExercise(created.toObject ? created.toObject() : created),
    created: true,
    source: generated.source || 'GEMINI_AI',
  };
}

module.exports = {
  ensureExerciseSubstitutionsSeeded,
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
