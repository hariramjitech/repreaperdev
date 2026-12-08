const mongoose = require('mongoose');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { ExerciseModel, EquipmentTypes } = require('../models/exercise.model');
const { ProfileModel } = require('../models/profile.model');
const geminiService = require('./gemini.service');
const { ROUTINE_TARGET_MUSCLES } = require('../constants/routine.constants');
const ApiError = require('../utils/ApiError');

function formatRoutine(routine) {
  if (!routine) return null;
  const r = routine.toObject ? routine.toObject({ virtuals: true }) : { ...routine };
  if (!r.exercises && r.schedule) {
    r.exercises = r.schedule.flatMap((d) => d.exercises || []);
  }
  return r;
}

/**
 * Lists active routines for a user, including pre-built system templates.
 */
async function getUserRoutines(userId) {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Workout routines are currently unavailable. Please try again shortly.');
  }
  const routines = await WorkoutRoutineModel.find({
    $or: [{ userId }, { isTemplate: true }],
    isArchived: false,
  })
    .sort({ isTemplate: -1, updatedAt: -1 })
    .lean();

  return routines.map(formatRoutine);
}

/**
 * Retrieves a single routine by ID with ownership verification.
 */
async function getRoutineById(id, userId) {
  const routine = await WorkoutRoutineModel.findById(id).lean();
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }

  // Allow access if owner or if it is a public template
  if (!routine.isTemplate && (!routine.userId || routine.userId.toString() !== userId.toString())) {
    throw ApiError.forbidden('You do not have access to view this routine');
  }

  return formatRoutine(routine);
}

async function validateUserRoutineScheduleExercises(schedule) {
  if (!Array.isArray(schedule) || schedule.length === 0) return schedule;
  const exerciseIds = [...new Set(
    schedule.flatMap((day) => (day.exercises || []).map((ex) => String(ex?.exerciseId || '')).filter(Boolean))
  )];
  if (exerciseIds.length === 0) return schedule;
  if (exerciseIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw ApiError.badRequest('Every routine exercise must reference a valid exercise ID from the catalogue.');
  }
  if (mongoose.connection.readyState !== 1 || typeof ExerciseModel.find !== 'function') {
    return schedule;
  }
  const exercises = await ExerciseModel.find({
    _id: { $in: exerciseIds },
    isPublished: { $ne: false },
  }).select('_id canonicalName').lean();
  const byId = new Map(exercises.map((ex) => [String(ex._id), ex]));
  if (byId.size !== exerciseIds.length) {
    throw ApiError.badRequest('One or more routine exercises are missing or unpublished.');
  }
  return schedule.map((day) => ({
    ...day,
    exercises: (day.exercises || []).map((ex) => {
      const cat = byId.get(String(ex.exerciseId));
      return cat ? { ...ex, exerciseId: cat._id, exerciseName: cat.canonicalName } : ex;
    }),
  }));
}

/**
 * Creates a new custom routine for the user.
 */
async function createRoutine(userId, data) {
  let schedule = data.schedule || [];
  if (schedule.length === 0 && Array.isArray(data.exercises) && data.exercises.length > 0) {
    schedule = [
      {
        dayNumber: 1,
        dayName: data.name || 'Day 1',
        targetMuscleGroups: [],
        isRestDay: false,
        exercises: data.exercises,
      },
    ];
  }
  schedule = await validateUserRoutineScheduleExercises(schedule);

  const routine = await WorkoutRoutineModel.create({
    name: data.name,
    description: data.description || '',
    splitType: data.splitType || 'CUSTOM',
    daysPerWeek: data.daysPerWeek || 4,
    schedule,
    userId,
    isTemplate: false,
    isArchived: false,
  });

  return formatRoutine(routine);
}

/**
 * Updates a routine with strict ownership check (BOLA defense).
 */
async function updateRoutine(id, userId, updates) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }

  if (routine.isTemplate || !routine.userId || routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to modify this routine');
  }

  const nextUpdates = { ...updates };
  if (Array.isArray(nextUpdates.schedule)) {
    nextUpdates.schedule = await validateUserRoutineScheduleExercises(nextUpdates.schedule);
  }
  Object.assign(routine, nextUpdates);
  await routine.save();
  return formatRoutine(routine);
}

/**
 * Archives (soft deletes) a user's routine.
 */
async function deleteRoutine(id, userId) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }

  if (routine.isTemplate || !routine.userId || routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to delete this routine');
  }

  routine.isArchived = true;
  await routine.save();
  return { success: true, message: 'Routine archived successfully' };
}

async function listAdminTemplates() {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Workout routines are currently unavailable. Please try again shortly.');
  }
  const templates = await WorkoutRoutineModel.find({ isTemplate: true })
    .sort({ isArchived: 1, name: 1 })
    .lean();
  return templates.map(formatRoutine);
}

async function createAdminTemplate(data) {
  const schedule = await normalizeTemplateSchedule(data.schedule, data.daysPerWeek);
  const duplicate = await WorkoutRoutineModel.exists({
    isTemplate: true,
    isArchived: false,
    name: { $regex: new RegExp(`^${escapeRegex(data.name)}$`, 'i') },
  });
  if (duplicate) throw ApiError.conflict('An active routine template with this name already exists.');
  const template = await WorkoutRoutineModel.create({
    ...data,
    schedule,
    isTemplate: true,
    isArchived: false,
  });
  return formatRoutine(template);
}

async function updateAdminTemplate(id, data) {
  const template = await WorkoutRoutineModel.findOne({ _id: id, isTemplate: true });
  if (!template) throw ApiError.notFound('Routine template not found.');
  const duplicate = await WorkoutRoutineModel.exists({
    _id: { $ne: id },
    isTemplate: true,
    isArchived: false,
    name: { $regex: new RegExp(`^${escapeRegex(data.name)}$`, 'i') },
  });
  if (duplicate) throw ApiError.conflict('An active routine template with this name already exists.');
  const schedule = await normalizeTemplateSchedule(data.schedule, data.daysPerWeek);
  Object.assign(template, data, { schedule, isArchived: false });
  await template.save();
  return formatRoutine(template);
}

async function archiveAdminTemplate(id) {
  const template = await WorkoutRoutineModel.findOne({ _id: id, isTemplate: true });
  if (!template) throw ApiError.notFound('Routine template not found.');
  template.isArchived = true;
  await template.save();
  return { success: true, message: 'Routine template archived successfully.' };
}

async function normalizeTemplateSchedule(schedule, daysPerWeek) {
  if (schedule.length !== daysPerWeek) {
    throw ApiError.badRequest('The number of scheduled days must match daysPerWeek.');
  }
  if (schedule.some((day) => day.exercises.length === 0)) {
    throw ApiError.badRequest('Every routine-template day must include at least one exercise.');
  }
  if (new Set(schedule.map((day) => day.dayNumber)).size !== schedule.length) {
    throw ApiError.badRequest('Routine-template day numbers must be unique.');
  }
  const exerciseIds = [...new Set(
    schedule.flatMap((day) => day.exercises.map((exercise) => exercise.exerciseId))
  )];
  if (exerciseIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw ApiError.badRequest('Every routine-template exercise must reference an exercise from the catalogue.');
  }
  const exercises = await ExerciseModel.find({
    _id: { $in: exerciseIds },
    isPublished: { $ne: false },
  }).select('canonicalName').lean();
  if (exercises.length !== exerciseIds.length) {
    throw ApiError.badRequest('A routine-template exercise is missing or unpublished.');
  }
  const exercisesById = new Map(exercises.map((exercise) => [String(exercise._id), exercise]));
  return schedule.map((day) => ({
    ...day,
    exercises: day.exercises.map((exercise) => {
      const catalogExercise = exercisesById.get(String(exercise.exerciseId));
      return {
        ...exercise,
        exerciseId: catalogExercise._id,
        exerciseName: catalogExercise.canonicalName,
      };
    }),
  }));
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Automatically generates a personalized routine based on profile or inputs.
 * Splits:
 *   3 days -> FULL_BODY (A, B, C)
 *   4 days -> UPPER_LOWER (Upper 1, Lower 1, Upper 2, Lower 2)
 *   5-6 days -> PUSH_PULL_LEGS
 */
async function generateAutoRoutine(userId, overrides = {}) {
  const draft = await buildAutoRoutineDraft(userId, overrides);
  return WorkoutRoutineModel.create({
    ...draft,
    userId,
    isTemplate: false,
  });
}

async function buildAutoRoutineDraft(userId, overrides = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Workout routines are currently unavailable. Please try again shortly.');
  }
  const profile = await ProfileModel.findOne({ userId }).lean();

  const rawRequestedDays = Number(overrides.daysPerWeek || profile?.trainingDaysPerWeek || 4);
  const requestedDays = Number.isFinite(rawRequestedDays) ? rawRequestedDays : 4;
  const goal = overrides.primaryGoal || profile?.primaryGoal || 'STRENGTH';
  let split = overrides.splitType;

  if (!split) {
    if (requestedDays <= 3) split = 'FULL_BODY';
    else if (requestedDays === 4) split = 'UPPER_LOWER';
    else split = 'PUSH_PULL_LEGS';
  }
  const effectiveSplit = ['FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS'].includes(split)
    ? split
    : (requestedDays <= 3 ? 'FULL_BODY' : requestedDays === 4 ? 'UPPER_LOWER' : 'PUSH_PULL_LEGS');
  const splitMaximumDays = effectiveSplit === 'FULL_BODY' ? 3 : effectiveSplit === 'UPPER_LOWER' ? 4 : 6;
  const days = Math.min(splitMaximumDays, 6, Math.max(2, requestedDays));

  // Query available exercises from catalog
  const requestedEquipment = Array.isArray(overrides.equipment) && overrides.equipment.length
    ? overrides.equipment
    : profile?.equipmentAccess;
  const equipment = Array.isArray(requestedEquipment)
    ? requestedEquipment.filter((item) => EquipmentTypes.includes(item))
    : [];
  if (equipment.length === 0) equipment.push('BODYWEIGHT', 'BARBELL', 'DUMBBELLS');
  const exerciseFilter = { isPublished: true };
  if (!equipment.includes('FULL_GYM')) {
    exerciseFilter.equipmentRequired = { $in: equipment };
  }
  const allExercises = await ExerciseModel.find(exerciseFilter).lean();
  if (allExercises.length === 0) {
    throw ApiError.serviceUnavailable(
      'No published exercises match the available equipment. Check the exercise catalogue and profile equipment settings.'
    );
  }

  const schedule = buildSplitSchedule(effectiveSplit, days, allExercises, goal);
  if (schedule.some((day) => day.exercises.length < 3)) {
    throw ApiError.serviceUnavailable(
      'The exercise catalogue does not contain enough distinct exercises for this split and equipment selection.'
    );
  }

  return {
    name: `Personalized ${formatSplitName(effectiveSplit)} (${days}-Day)`,
    description: `Auto-generated training program optimized for ${goal.toLowerCase()} with ${days} sessions per week.`,
    splitType: effectiveSplit,
    daysPerWeek: days,
    isTemplate: false,
    schedule,
  };
}

async function previewAutoRoutine(userId, overrides = {}) {
  return buildAutoRoutineDraft(userId, overrides);
}

async function getRecentWorkoutHistorySummary(userId) {
  if (typeof WorkoutSessionModel?.find !== 'function') return null;
  if (!mongoose.connection?.db && WorkoutSessionModel.find === mongoose.Model.find) {
    return null;
  }
  try {
    const recentSessions = await WorkoutSessionModel.find({
      userId,
      status: 'COMPLETED',
    })
      .sort({ completedAt: -1, startedAt: -1 })
      .limit(8)
      .select('title startedAt completedAt durationSeconds totalVolumeKg avgRpe sets.exerciseName sets.weightKg sets.repsCompleted sets.rpe sets.isCompleted')
      .lean();

    if (!Array.isArray(recentSessions) || recentSessions.length === 0) {
      return null;
    }

    const exerciseStats = new Map();
    let totalRpe = 0;
    let rpeCount = 0;
    let totalVolumeKg = 0;

    for (const session of recentSessions) {
      if (session.totalVolumeKg != null && Number.isFinite(Number(session.totalVolumeKg)) && Number(session.totalVolumeKg) >= 0) {
        totalVolumeKg += Number(session.totalVolumeKg);
      }
      if (session.avgRpe != null && Number.isFinite(Number(session.avgRpe)) && Number(session.avgRpe) > 0) {
        totalRpe += Number(session.avgRpe);
        rpeCount += 1;
      }
      for (const set of session.sets || []) {
        if (set?.isCompleted === false || !set?.exerciseName) continue;
        const current = exerciseStats.get(set.exerciseName) || {
          name: set.exerciseName,
          sets: 0,
          maxWeightKg: 0,
        };
        current.sets += 1;
        const weight = Number(set.weightKg) || 0;
        if (weight > current.maxWeightKg) current.maxWeightKg = weight;
        exerciseStats.set(set.exerciseName, current);
      }
    }

    const topExercises = [...exerciseStats.values()]
      .sort((a, b) => b.sets - a.sets)
      .slice(0, 10)
      .map((item) =>
        item.maxWeightKg > 0
          ? `${item.name} (${item.sets} sets, max ${item.maxWeightKg}kg)`
          : `${item.name} (${item.sets} sets)`
      );

    return {
      sessionsCompleted: recentSessions.length,
      avgVolumeKg: Math.round(totalVolumeKg / recentSessions.length),
      avgRpe: rpeCount > 0 ? Number((totalRpe / rpeCount).toFixed(1)) : null,
      recentTitles: recentSessions.map((s) => s.title).filter(Boolean).slice(0, 5),
      topExercises,
    };
  } catch {
    return null;
  }
}

async function generateAiRoutineDraft(userId, options = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Workout routines are currently unavailable. Please try again shortly.');
  }

  const [profile, workoutHistorySummary] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    getRecentWorkoutHistorySummary(userId),
  ]);
  const daysPerWeek = Math.min(6, Math.max(2, Number(options.daysPerWeek || profile?.trainingDaysPerWeek || 4)));
  const goal = options.goal || profile?.primaryGoal || 'STRENGTH';
  const experience = options.experience || profile?.experienceLevel || 'INTERMEDIATE';
  const rawPreferredSplit = options.splitType || profile?.trainingSplit || null;
  const preferredSplit = rawPreferredSplit && rawPreferredSplit !== 'CUSTOM' ? rawPreferredSplit : null;
  const bodyWeightKg = profile?.weight != null && Number.isFinite(Number(profile.weight)) && Number(profile.weight) > 0
    ? Number(profile.weight)
    : null;
  const targetWeightKg = profile?.targetWeight != null && Number.isFinite(Number(profile.targetWeight)) && Number(profile.targetWeight) > 0
    ? Number(profile.targetWeight)
    : null;
  const targetMuscles = Array.isArray(options.targetMuscles)
    ? [...new Set(options.targetMuscles.filter((muscle) => ROUTINE_TARGET_MUSCLES.includes(muscle)))]
    : [];
  const profileEquipment = Array.isArray(profile?.equipmentAccess) ? profile.equipmentAccess : [];
  const requestedEquipment = Array.isArray(options.equipment) && options.equipment.length
    ? options.equipment
    : profileEquipment;
  const equipment = [...new Set(requestedEquipment.filter((item) => EquipmentTypes.includes(item)))];
  if (equipment.length === 0) equipment.push('BODYWEIGHT', 'BARBELL', 'DUMBBELLS');

  const exerciseFilter = { isPublished: { $ne: false } };
  if (!equipment.includes('FULL_GYM')) {
    exerciseFilter.equipmentRequired = { $in: equipment };
  }
  const exercises = await ExerciseModel.find(exerciseFilter)
    .select('canonicalName aliases movementPattern primaryMuscle secondaryMuscles equipmentRequired')
    .sort({ canonicalName: 1 })
    .lean();
  if (exercises.length === 0) {
    throw ApiError.serviceUnavailable(
      'No published exercises match the available equipment. Check the exercise catalogue and profile equipment settings.'
    );
  }

  const aiRoutine = await geminiService.generateAiRoutine({
    goal,
    daysPerWeek,
    equipment,
    experience,
    targetMuscles,
    availableExercises: exercises.map((exercise) => exercise.canonicalName),
    bodyWeightKg,
    targetWeightKg,
    injuriesOrLimitations: profile?.injuriesOrLimitations || '',
    preferredSplit,
    workoutHistorySummary,
  });
  if (!aiRoutine) {
    return buildAiRoutineFallback(userId, { daysPerWeek, goal, equipment, splitType: preferredSplit });
  }

  const schedule = mapAiRoutineToSchedule(aiRoutine, exercises, daysPerWeek, targetMuscles);
  if (!schedule) {
    return buildAiRoutineFallback(userId, { daysPerWeek, goal, equipment, splitType: preferredSplit });
  }
  const splitType = ['FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS'].includes(preferredSplit)
    ? preferredSplit
    : (daysPerWeek <= 3 ? 'FULL_BODY' : daysPerWeek === 4 ? 'UPPER_LOWER' : 'PUSH_PULL_LEGS');

  return {
    name: typeof aiRoutine?.name === 'string' && aiRoutine.name.trim()
      ? aiRoutine.name.trim().slice(0, 80)
      : `Personalized ${formatSplitName(splitType)} (${daysPerWeek}-Day)`,
    description: typeof aiRoutine?.description === 'string'
      ? aiRoutine.description.trim().slice(0, 500)
      : `A ${goal.toLowerCase()} plan generated for ${daysPerWeek} training days per week.`,
    splitType,
    daysPerWeek,
    schedule,
    generationSource: 'AI',
  };
}

async function buildAiRoutineFallback(userId, { daysPerWeek, goal, equipment, splitType }) {
  console.warn('[Routine Service] Gemini routine unavailable; using catalogue-based fallback.');
  const resolvedSplitType = ['FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS'].includes(splitType)
    ? splitType
    : (daysPerWeek <= 3 ? 'FULL_BODY' : daysPerWeek === 4 ? 'UPPER_LOWER' : 'PUSH_PULL_LEGS');
  const fallback = await buildAutoRoutineDraft(userId, {
    splitType: resolvedSplitType,
    daysPerWeek,
    primaryGoal: goal,
    equipment,
  });
  return {
    ...fallback,
    name: `Catalogue fallback: ${fallback.name}`.slice(0, 80),
    description: 'Gemini was unavailable or returned an unusable plan. This balanced fallback uses published catalogue exercises and your goal, training days, and equipment; it may not fully reflect selected muscle targets.',
    generationSource: 'CATALOG_FALLBACK',
  };
}

function mapAiRoutineToSchedule(aiRoutine, exercises, daysPerWeek, targetMuscles = []) {
  if (!aiRoutine || !Array.isArray(aiRoutine.days) || aiRoutine.days.length !== daysPerWeek) return null;
  const allowedMuscles = new Set(
    targetMuscles.length ? targetMuscles : ROUTINE_TARGET_MUSCLES
  );
  const muscleLabels = new Map(
    ROUTINE_TARGET_MUSCLES.map((muscle) => [muscle.toLowerCase(), muscle])
  );
  const exerciseByName = new Map(
    exercises.map((exercise) => [exercise.canonicalName.toLowerCase(), exercise])
  );
  const schedule = aiRoutine.days.map((day, dayIndex) => {
    if (!day || typeof day !== 'object') return null;
    const dayExercises = Array.isArray(day.exercises) ? day.exercises : [];
    const seenExerciseIds = new Set();
    const mappedExercises = dayExercises.slice(0, 6).flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const name = typeof item.name === 'string' ? item.name.trim().toLowerCase() : '';
      const exercise = exerciseByName.get(name);
      if (!exercise) return [];
      const exerciseKey = String(exercise._id);
      if (seenExerciseIds.has(exerciseKey)) return [];
      seenExerciseIds.add(exerciseKey);
      const repsMin = clampRoutineValue(item.repsMin, 8, 1, 100);
      const repsMax = Math.max(repsMin, clampRoutineValue(item.repsMax, 12, 1, 100));
      return [{
        exerciseId: exercise._id,
        exerciseName: exercise.canonicalName,
        orderIndex: seenExerciseIds.size - 1,
        targetSets: clampRoutineValue(item.sets, 3, 1, 12),
        targetRepsMin: repsMin,
        targetRepsMax: repsMax,
        targetRpe: clampRoutineValue(item.rpe, 8, 1, 10),
        restSeconds: clampRoutineValue(item.restSeconds, 90, 15, 600),
      }];
    });
    if (mappedExercises.length < 3) return null;
    return {
      dayNumber: dayIndex + 1,
      dayName: typeof day.name === 'string' && day.name.trim()
        ? day.name.trim().slice(0, 60)
        : `Day ${dayIndex + 1}`,
      targetMuscleGroups: Array.isArray(day.muscles)
        ? [...new Set(day.muscles.flatMap((muscle) => {
            if (typeof muscle !== 'string') return [];
            const label = muscleLabels.get(muscle.trim().toLowerCase());
            return label && allowedMuscles.has(label) ? [label] : [];
          }))].slice(0, 8)
        : [],
      isRestDay: false,
      exercises: mappedExercises,
    };
  });
  return schedule.every(Boolean) ? schedule : null;
}

function clampRoutineValue(value, fallback, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
}

// ───────────────────── Split Builders ─────────────────────

function buildSplitSchedule(split, days, exercises, goal) {
  const schedule = [];

  const createDayExercisePicker = () => {
    const usedExerciseIds = new Set();
    return (pattern) => {
      const match = exercises.find((exercise) =>
        exercise.movementPattern === pattern && !usedExerciseIds.has(String(exercise._id))
      );
      if (!match) return null;
      usedExerciseIds.add(String(match._id));
      return {
        exerciseId: match._id,
        exerciseName: match.canonicalName,
        targetSets: goal === 'STRENGTH' ? 4 : 3,
        targetRepsMin: goal === 'STRENGTH' ? 5 : 8,
        targetRepsMax: goal === 'STRENGTH' ? 8 : 12,
        targetRpe: 8,
        restSeconds: goal === 'STRENGTH' ? 120 : 90,
      };
    };
  };

  if (split === 'FULL_BODY') {
    for (let dayNum = 1; dayNum <= Math.min(3, days); dayNum++) {
      const dayLetter = String.fromCharCode(64 + dayNum);
      const isEven = dayNum % 2 === 0;
      const findExercise = createDayExercisePicker();

      schedule.push({
        dayNumber: dayNum,
        dayName: `Full Body ${dayLetter}`,
        targetMuscleGroups: ['Chest', 'Back', 'Quadriceps', 'Hamstrings', 'Deltoids'],
        isRestDay: false,
        exercises: [
          {
            ...findExercise(isEven ? 'HINGE' : 'SQUAT'),
            orderIndex: 0,
          },
          {
            ...findExercise(isEven ? 'PUSH_VERTICAL' : 'PUSH_HORIZONTAL'),
            orderIndex: 1,
          },
          {
            ...findExercise(isEven ? 'PULL_HORIZONTAL' : 'PULL_VERTICAL'),
            orderIndex: 2,
          },
          {
            ...findExercise(isEven ? 'SQUAT' : 'HINGE'),
            orderIndex: 3,
          },
          {
            ...findExercise('CORE'),
            orderIndex: 4,
          },
        ].filter((e) => e && e.exerciseId),
      });
    }
  } else if (split === 'UPPER_LOWER') {
    const dayBlueprints = [
      { name: 'Upper Strength', upper: true },
      { name: 'Lower Strength', upper: false },
      { name: 'Upper Hypertrophy', upper: true },
      { name: 'Lower Hypertrophy', upper: false },
    ];

    for (let i = 0; i < Math.min(4, days); i++) {
      const bp = dayBlueprints[i];
      const findExercise = createDayExercisePicker();
      if (bp.upper) {
        schedule.push({
          dayNumber: i + 1,
          dayName: bp.name,
          targetMuscleGroups: ['Chest', 'Back', 'Shoulders', 'Arms'],
          isRestDay: false,
          exercises: [
            { ...findExercise('PUSH_HORIZONTAL'), orderIndex: 0 },
            { ...findExercise('PULL_HORIZONTAL'), orderIndex: 1 },
            { ...findExercise('PUSH_VERTICAL'), orderIndex: 2 },
            { ...findExercise('PULL_VERTICAL'), orderIndex: 3 },
            { ...findExercise('ISOLATION'), orderIndex: 4 },
          ].filter((e) => e && e.exerciseId),
        });
      } else {
        schedule.push({
          dayNumber: i + 1,
          dayName: bp.name,
          targetMuscleGroups: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Core'],
          isRestDay: false,
          exercises: [
            { ...findExercise('SQUAT'), orderIndex: 0 },
            { ...findExercise('HINGE'), orderIndex: 1 },
            { ...findExercise('SQUAT'), orderIndex: 2 },
            { ...findExercise('CORE'), orderIndex: 3 },
          ].filter((e) => e && e.exerciseId),
        });
      }
    }
  } else {
    // PUSH_PULL_LEGS
    const pplTypes = ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'];
    for (let i = 0; i < Math.min(6, days); i++) {
      const type = pplTypes[i];
      const findExercise = createDayExercisePicker();
      let patterns = [];
      let muscles = [];

      if (type === 'Push') {
        patterns = ['PUSH_HORIZONTAL', 'PUSH_VERTICAL', 'PUSH_HORIZONTAL', 'ISOLATION'];
        muscles = ['Chest', 'Shoulders', 'Triceps'];
      } else if (type === 'Pull') {
        patterns = ['PULL_VERTICAL', 'PULL_HORIZONTAL', 'PULL_HORIZONTAL', 'ISOLATION'];
        muscles = ['Lats', 'Upper Back', 'Biceps'];
      } else {
        patterns = ['SQUAT', 'HINGE', 'SQUAT', 'CORE'];
        muscles = ['Quads', 'Hamstrings', 'Glutes', 'Calves'];
      }

      schedule.push({
        dayNumber: i + 1,
        dayName: `${type} Day`,
        targetMuscleGroups: muscles,
        isRestDay: false,
        exercises: patterns
          .map((pat, idx) => ({ ...findExercise(pat), orderIndex: idx }))
          .filter((e) => e && e.exerciseId),
      });
    }
  }

  return schedule;
}

function formatSplitName(split) {
  switch (split) {
    case 'FULL_BODY':
      return 'Full Body Split';
    case 'UPPER_LOWER':
      return 'Upper / Lower Split';
    case 'PUSH_PULL_LEGS':
      return 'Push / Pull / Legs Split';
    default:
      return 'Custom Routine';
  }
}

module.exports = {
  getUserRoutines,
  getRoutineById,
  createRoutine,
  updateRoutine,
  deleteRoutine,
  listAdminTemplates,
  createAdminTemplate,
  updateAdminTemplate,
  archiveAdminTemplate,
  generateAutoRoutine,
  previewAutoRoutine,
  generateAiRoutineDraft,
  mapAiRoutineToSchedule,
};
