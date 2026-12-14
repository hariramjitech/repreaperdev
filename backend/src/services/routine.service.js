const mongoose = require('mongoose');
const { WorkoutRoutineModel, AiRoutineSplitTypes } = require('../models/workoutRoutine.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { ExerciseModel, EquipmentTypes, inferExerciseLaterality } = require('../models/exercise.model');
const { ProfileModel } = require('../models/profile.model');
const geminiService = require('./gemini.service');
const { ROUTINE_TARGET_MUSCLES } = require('../constants/routine.constants');
const cache = require('../utils/cache');
const ApiError = require('../utils/ApiError');

async function invalidateRoutineCache() {
  await cache.delByPrefix('routine:').catch(() => {});
}

async function buildExerciseMetaMapForRoutines(routines) {
  const list = (Array.isArray(routines) ? routines : [routines]).filter(Boolean);
  if (
    list.length === 0 ||
    mongoose.connection?.readyState !== 1 ||
    typeof ExerciseModel?.find !== 'function'
  ) {
    return new Map();
  }

  const ids = [
    ...new Set(
      list.flatMap((r) => [
        ...(r.schedule || []).flatMap((d) => (d.exercises || []).map((ex) => String(ex?.exerciseId || ''))),
        ...(r.exercises || []).map((ex) => String(ex?.exerciseId || '')),
      ]).filter((id) => mongoose.isValidObjectId(id))
    ),
  ];
  if (ids.length === 0) return new Map();

  try {
    let query = ExerciseModel.find({ _id: { $in: ids } });
    if (typeof query?.select === 'function') {
      query = query.select(
        '_id exerciseCode canonicalName primaryMuscle secondaryMuscles equipmentRequired movementPattern laterality mechanics force exerciseType imageDemoUrl videoDemoUrl'
      );
    }
    const docs = typeof query?.lean === 'function' ? await query.lean() : await query;
    return new Map(
      (Array.isArray(docs) ? docs : []).map((doc) => [
        String(doc._id),
        { ...doc, laterality: inferExerciseLaterality(doc) },
      ])
    );
  } catch {
    return new Map();
  }
}

function enrichRoutineExercise(ex, exerciseMetaMap) {
  if (!ex) return ex;
  const plain = ex.toObject ? ex.toObject() : { ...ex };
  const exId = plain.exerciseId ? String(plain.exerciseId) : '';
  const meta = exerciseMetaMap instanceof Map && exId ? exerciseMetaMap.get(exId) : null;
  if (!meta) return plain;
  return {
    ...plain,
    exerciseName: plain.exerciseName || meta.canonicalName,
    ...(meta.exerciseCode ? { exerciseCode: meta.exerciseCode } : {}),
    ...(meta.primaryMuscle ? { primaryMuscle: meta.primaryMuscle } : {}),
    ...(Array.isArray(meta.secondaryMuscles) ? { secondaryMuscles: meta.secondaryMuscles } : {}),
    ...(meta.equipmentRequired ? { equipmentRequired: meta.equipmentRequired } : {}),
    ...(meta.movementPattern ? { movementPattern: meta.movementPattern } : {}),
    laterality: meta.laterality || plain.laterality || 'BILATERAL',
    ...(meta.mechanics ? { mechanics: meta.mechanics } : {}),
    ...(meta.force ? { force: meta.force } : {}),
    ...(meta.exerciseType ? { exerciseType: meta.exerciseType } : {}),
    ...(meta.imageDemoUrl ? { imageDemoUrl: meta.imageDemoUrl } : {}),
    ...(meta.videoDemoUrl ? { videoDemoUrl: meta.videoDemoUrl } : {}),
  };
}

function formatRoutine(routine, exerciseMetaMap = null) {
  if (!routine) return null;
  const r = routine.toObject ? routine.toObject({ virtuals: true }) : { ...routine };
  r.isActive = r.isActive !== false;
  if (Array.isArray(r.schedule)) {
    r.schedule = r.schedule.map((day) => ({
      ...day,
      exercises: (day.exercises || []).map((ex) => enrichRoutineExercise(ex, exerciseMetaMap)),
    }));
  }
  if (!r.exercises && r.schedule) {
    r.exercises = r.schedule.flatMap((d) => d.exercises || []);
  } else if (Array.isArray(r.exercises)) {
    r.exercises = r.exercises.map((ex) => enrichRoutineExercise(ex, exerciseMetaMap));
  }
  return r;
}

async function populateAndFormatRoutines(routines) {
  const list = Array.isArray(routines) ? routines : [routines];
  const metaMap = await buildExerciseMetaMapForRoutines(list);
  return list.map((r) => formatRoutine(r, metaMap));
}

/**
 * Lists active routines for a user, including pre-built system templates.
 */
async function getUserRoutines(userId, query = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Workout routines are currently unavailable. Please try again shortly.');
  }
  const filter = {
    $or: [{ userId }, { isTemplate: true }],
    isArchived: false,
  };
  if (query?.activeOnly === true || query?.activeOnly === 'true') {
    filter.isActive = { $ne: false };
  }
  const routines = await WorkoutRoutineModel.find(filter)
    .sort({ isTemplate: -1, updatedAt: -1 })
    .lean();

  if (!routines || routines.length === 0) return [];
  return populateAndFormatRoutines(routines);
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

  const [populated] = await populateAndFormatRoutines([routine]);
  return populated;
}

async function validateUserRoutineScheduleExercises(schedule) {
  if (!Array.isArray(schedule) || schedule.length === 0) return schedule;
  const exerciseIds = [...new Set(
    schedule.flatMap((day) => (day.exercises || []).map((ex) => String(ex?.exerciseId || '')).filter(Boolean))
  )];
  if (exerciseIds.length === 0) {
    return schedule.map((day, idx) => ({
      ...day,
      dayNumber: day.dayNumber || idx + 1,
      exercises: [],
    }));
  }
  if (exerciseIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw ApiError.badRequest('Every routine exercise must reference a valid exercise ID from the catalogue.');
  }
  if (mongoose.connection.readyState !== 1 || typeof ExerciseModel.find !== 'function') {
    return schedule.map((day, dIdx) => ({
      ...day,
      dayNumber: day.dayNumber || dIdx + 1,
      exercises: (day.exercises || []).map((ex, eIdx) => {
        const minReps = Math.max(1, Math.min(100, Number(ex.targetRepsMin) || 8));
        const maxReps = Math.max(minReps, Math.min(100, Number(ex.targetRepsMax) || 12));
        return {
          ...ex,
          orderIndex: eIdx,
          targetRepsMin: minReps,
          targetRepsMax: maxReps,
        };
      }),
    }));
  }
  const exercises = await ExerciseModel.find({
    _id: { $in: exerciseIds },
    isPublished: { $ne: false },
  }).select('_id canonicalName').lean();
  const byId = new Map(exercises.map((ex) => [String(ex._id), ex]));
  if (byId.size !== exerciseIds.length) {
    throw ApiError.badRequest('One or more routine exercises are missing or unpublished.');
  }
  return schedule.map((day, dIdx) => ({
    ...day,
    dayNumber: day.dayNumber || dIdx + 1,
    exercises: (day.exercises || []).map((ex, eIdx) => {
      const cat = byId.get(String(ex.exerciseId));
      const minReps = Math.max(1, Math.min(100, Number(ex.targetRepsMin) || 8));
      const maxReps = Math.max(minReps, Math.min(100, Number(ex.targetRepsMax) || 12));
      return {
        ...ex,
        ...(cat ? { exerciseId: cat._id, exerciseName: cat.canonicalName } : {}),
        orderIndex: eIdx,
        targetRepsMin: minReps,
        targetRepsMax: maxReps,
      };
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
    daysPerWeek: data.daysPerWeek || Math.max(1, schedule.length || 1),
    schedule,
    userId,
    isTemplate: false,
    isActive: data.isActive !== false,
    isArchived: false,
    estimatedDurationMinutes: data.estimatedDurationMinutes ?? null,
    intensityNumber: data.intensityNumber ?? 1.0,
  });

  await invalidateRoutineCache();
  const [populated] = await populateAndFormatRoutines([routine]);
  return populated;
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
  if (!Array.isArray(nextUpdates.schedule) && Array.isArray(nextUpdates.exercises)) {
    const existingSchedule = Array.isArray(routine.schedule) ? routine.schedule.map((d) => (d.toObject ? d.toObject() : { ...d })) : [];
    if (existingSchedule.length > 0) {
      const targetIdx = Math.max(0, existingSchedule.findIndex((d) => !d.isRestDay));
      existingSchedule[targetIdx] = {
        ...existingSchedule[targetIdx],
        isRestDay: false,
        exercises: nextUpdates.exercises,
      };
      nextUpdates.schedule = existingSchedule;
    } else {
      nextUpdates.schedule = [
        {
          dayNumber: 1,
          dayName: nextUpdates.name || routine.name || 'Day 1',
          targetMuscleGroups: [],
          isRestDay: false,
          exercises: nextUpdates.exercises,
        },
      ];
    }
    delete nextUpdates.exercises;
  }

  if (Array.isArray(nextUpdates.schedule)) {
    nextUpdates.schedule = await validateUserRoutineScheduleExercises(nextUpdates.schedule);
  }
  Object.assign(routine, nextUpdates);
  if (typeof routine.markModified === 'function' && Array.isArray(nextUpdates.schedule)) {
    routine.markModified('schedule');
  }
  await routine.save();
  await invalidateRoutineCache();
  const [populated] = await populateAndFormatRoutines([routine]);
  return populated;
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
  await invalidateRoutineCache();
  return { success: true, message: 'Routine archived successfully' };
}

async function toggleRoutineActive(id, userId, explicitIsActive) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }
  if (routine.isTemplate || !routine.userId || routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to modify this routine');
  }

  routine.isActive = typeof explicitIsActive === 'boolean' ? explicitIsActive : !(routine.isActive !== false);
  await routine.save();
  await invalidateRoutineCache();
  const [populated] = await populateAndFormatRoutines([routine]);
  return populated;
}

async function addExerciseToRoutine(id, userId, exerciseInput) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }
  if (routine.isTemplate || !routine.userId || routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to modify this routine');
  }

  const schedule = Array.isArray(routine.schedule)
    ? routine.schedule.map((d) => (d.toObject ? d.toObject() : { ...d }))
    : [];

  let targetIdx = exerciseInput.dayNumber
    ? schedule.findIndex((d) => Number(d.dayNumber) === Number(exerciseInput.dayNumber))
    : schedule.findIndex((d) => !d.isRestDay);
  if (targetIdx < 0 && schedule.length > 0 && !exerciseInput.dayNumber) {
    targetIdx = 0;
  }

  const newEntry = {
    exerciseId: exerciseInput.exerciseId,
    exerciseName: exerciseInput.exerciseName || 'Exercise',
    orderIndex: 0,
    targetSets: Math.max(1, Math.min(12, Number(exerciseInput.targetSets) || 3)),
    targetRepsMin: Math.max(1, Math.min(100, Number(exerciseInput.targetRepsMin) || 8)),
    targetRepsMax: Math.max(1, Math.min(100, Number(exerciseInput.targetRepsMax) || 12)),
    targetRpe: Math.max(1, Math.min(10, Number(exerciseInput.targetRpe) || 8)),
    restSeconds: Math.max(15, Math.min(600, Number(exerciseInput.restSeconds) || 90)),
    notes: String(exerciseInput.notes || '').slice(0, 300),
  };

  if (targetIdx >= 0) {
    const day = schedule[targetIdx];
    const currentExercises = Array.isArray(day.exercises) ? day.exercises : [];
    schedule[targetIdx] = {
      ...day,
      isRestDay: false,
      exercises: [...currentExercises, { ...newEntry, orderIndex: currentExercises.length }],
    };
  } else {
    const dayNum = exerciseInput.dayNumber || schedule.length + 1;
    schedule.push({
      dayNumber: dayNum,
      dayName: `Day ${dayNum}`,
      targetMuscleGroups: [],
      isRestDay: false,
      exercises: [newEntry],
    });
  }

  routine.schedule = await validateUserRoutineScheduleExercises(schedule);
  if (typeof routine.markModified === 'function') routine.markModified('schedule');
  await routine.save();
  await invalidateRoutineCache();
  const [populated] = await populateAndFormatRoutines([routine]);
  return populated;
}

async function removeExerciseFromRoutine(id, userId, exerciseId, dayNumber = null) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }
  if (routine.isTemplate || !routine.userId || routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to modify this routine');
  }

  const targetId = String(exerciseId);
  let removed = false;
  const schedule = (routine.schedule || []).map((rawDay) => {
    const day = rawDay.toObject ? rawDay.toObject() : { ...rawDay };
    if (dayNumber && Number(day.dayNumber) !== Number(dayNumber)) {
      return day;
    }
    const filtered = (day.exercises || []).filter((ex) => {
      const match = String(ex.exerciseId) === targetId || (ex._id && String(ex._id) === targetId);
      if (match) removed = true;
      return !match;
    });
    return {
      ...day,
      exercises: filtered.map((ex, idx) => ({ ...ex, orderIndex: idx })),
    };
  });

  if (!removed) {
    throw ApiError.notFound('Exercise not found in routine');
  }

  routine.schedule = schedule;
  if (typeof routine.markModified === 'function') routine.markModified('schedule');
  await routine.save();
  await invalidateRoutineCache();
  const [populated] = await populateAndFormatRoutines([routine]);
  return populated;
}

async function reorderRoutineExercises(id, userId, { dayNumber, exerciseIds }) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }
  if (routine.isTemplate || !routine.userId || routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to modify this routine');
  }

  const schedule = (routine.schedule || []).map((d) => (d.toObject ? d.toObject() : { ...d }));
  let targetIdx = dayNumber
    ? schedule.findIndex((d) => Number(d.dayNumber) === Number(dayNumber))
    : schedule.findIndex((d) => !d.isRestDay);
  if (targetIdx < 0 && schedule.length > 0 && !dayNumber) targetIdx = 0;
  if (targetIdx < 0) {
    throw ApiError.notFound('Target routine day not found');
  }

  const day = schedule[targetIdx];
  const existing = Array.isArray(day.exercises) ? day.exercises : [];
  const usedIndices = new Set();
  const reordered = [];

  for (const idOrSubId of exerciseIds || []) {
    const idx = existing.findIndex(
      (ex, i) =>
        !usedIndices.has(i) &&
        (String(ex.exerciseId) === String(idOrSubId) || (ex._id && String(ex._id) === String(idOrSubId)))
    );
    if (idx >= 0) {
      usedIndices.add(idx);
      reordered.push({ ...existing[idx], orderIndex: reordered.length });
    }
  }
  existing.forEach((ex, i) => {
    if (!usedIndices.has(i)) {
      reordered.push({ ...ex, orderIndex: reordered.length });
    }
  });

  schedule[targetIdx] = { ...day, exercises: reordered };
  routine.schedule = schedule;
  if (typeof routine.markModified === 'function') routine.markModified('schedule');
  await routine.save();
  await invalidateRoutineCache();
  const [populated] = await populateAndFormatRoutines([routine]);
  return populated;
}

function extractRoutineExercisesFromWorkout(workout) {
  const sets = Array.isArray(workout?.sets) ? workout.sets : [];
  const grouped = new Map();

  for (const set of sets) {
    if (!set?.exerciseId || !mongoose.isValidObjectId(String(set.exerciseId))) continue;
    const key = String(set.exerciseId);
    if (!grouped.has(key)) {
      grouped.set(key, {
        exerciseId: key,
        exerciseName: set.exerciseName || 'Exercise',
        workingSets: [],
        allSets: [],
      });
    }
    const bucket = grouped.get(key);
    bucket.allSets.push(set);
    if (String(set.setType || set.type || 'WORKING').toUpperCase() !== 'WARMUP') {
      bucket.workingSets.push(set);
    }
  }

  return Array.from(grouped.values()).map((entry, idx) => {
    const sourceSets = entry.workingSets.length > 0 ? entry.workingSets : entry.allSets;
    const repsList = sourceSets
      .map((s) => Number(s.repsCompleted ?? s.reps))
      .filter((r) => Number.isFinite(r) && r > 0);
    const minReps = repsList.length > 0 ? Math.max(1, Math.min(100, Math.min(...repsList))) : 8;
    const maxReps = repsList.length > 0 ? Math.max(minReps, Math.min(100, Math.max(...repsList))) : Math.max(12, minReps);
    const rpeList = sourceSets
      .map((s) => Number(s.rpe))
      .filter((r) => Number.isFinite(r) && r >= 1 && r <= 10);
    const avgRpe = rpeList.length > 0
      ? Math.round(rpeList.reduce((sum, v) => sum + v, 0) / rpeList.length)
      : 8;

    return {
      exerciseId: entry.exerciseId,
      exerciseName: entry.exerciseName,
      orderIndex: idx,
      targetSets: Math.max(1, Math.min(12, sourceSets.length || 3)),
      targetRepsMin: minReps,
      targetRepsMax: maxReps,
      targetRpe: avgRpe,
      restSeconds: 90,
      notes: '',
    };
  });
}

async function createRoutineFromWorkout(userId, workoutId, options = {}) {
  const workoutQuery = WorkoutSessionModel.findOne({ _id: workoutId, userId });
  const workout = typeof workoutQuery?.lean === 'function' ? await workoutQuery.lean() : await workoutQuery;
  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  const exercises = extractRoutineExercisesFromWorkout(workout);
  if (exercises.length === 0) {
    throw ApiError.badRequest('Workout must contain at least one catalogue exercise to save as a routine.');
  }

  const routineName = String(options.name || workout.title || 'Saved Workout').trim().slice(0, 80) || 'Saved Workout';
  const description = options.description !== undefined
    ? String(options.description).trim().slice(0, 500)
    : `Saved from workout (${exercises.length} exercises)`;
  const dayName = String(options.dayName || routineName).trim().slice(0, 60) || 'Day 1';

  return createRoutine(userId, {
    name: routineName,
    description,
    splitType: options.splitType || 'CUSTOM',
    daysPerWeek: 1,
    schedule: [
      {
        dayNumber: 1,
        dayName,
        targetMuscleGroups: Array.isArray(workout.musclesWorked) ? workout.musclesWorked : [],
        isRestDay: false,
        exercises,
      },
    ],
  });
}

async function updateRoutineFromWorkout(routineId, userId, workoutId, options = {}) {
  const routine = await WorkoutRoutineModel.findById(routineId);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }
  if (routine.isTemplate || !routine.userId || routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to modify this routine');
  }

  const workoutQuery = WorkoutSessionModel.findOne({ _id: workoutId, userId });
  const workout = typeof workoutQuery?.lean === 'function' ? await workoutQuery.lean() : await workoutQuery;
  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  const exercises = extractRoutineExercisesFromWorkout(workout);
  if (exercises.length === 0) {
    throw ApiError.badRequest('Workout must contain at least one catalogue exercise to update this routine.');
  }

  const schedule = Array.isArray(routine.schedule)
    ? routine.schedule.map((d) => (d.toObject ? d.toObject() : { ...d }))
    : [];
  const requestedDay = options.dayNumber || workout.routineDayNumber || null;
  let targetIdx = requestedDay
    ? schedule.findIndex((d) => Number(d.dayNumber) === Number(requestedDay))
    : schedule.findIndex((d) => !d.isRestDay);
  if (targetIdx < 0 && schedule.length > 0 && !requestedDay) targetIdx = 0;

  if (targetIdx >= 0) {
    schedule[targetIdx] = {
      ...schedule[targetIdx],
      isRestDay: false,
      exercises,
    };
  } else {
    const dayNum = requestedDay || schedule.length + 1;
    schedule.push({
      dayNumber: dayNum,
      dayName: String(workout.title || `Day ${dayNum}`).trim().slice(0, 60),
      targetMuscleGroups: Array.isArray(workout.musclesWorked) ? workout.musclesWorked : [],
      isRestDay: false,
      exercises,
    });
  }

  const updates = { schedule };
  if (options.name) updates.name = String(options.name).trim().slice(0, 80);
  if (options.description !== undefined) updates.description = String(options.description).trim().slice(0, 500);

  return updateRoutine(routineId, userId, updates);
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
  const effectiveSplit = AiRoutineSplitTypes.includes(split)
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
  toggleRoutineActive,
  addExerciseToRoutine,
  removeExerciseFromRoutine,
  reorderRoutineExercises,
  extractRoutineExercisesFromWorkout,
  createRoutineFromWorkout,
  updateRoutineFromWorkout,
  listAdminTemplates,
  createAdminTemplate,
  updateAdminTemplate,
  archiveAdminTemplate,
  generateAutoRoutine,
  previewAutoRoutine,
  generateAiRoutineDraft,
  mapAiRoutineToSchedule,
};
