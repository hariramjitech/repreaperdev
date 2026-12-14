const mongoose = require('mongoose');
const { ExerciseModel, inferExerciseLaterality } = require('../../models/exercise.model');
const { GUARDRAIL_CONSTANTS } = require('../../constants/ranks.constants');
const ApiError = require('../../utils/ApiError');

function isValidTimezone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz.trim() });
    return true;
  } catch {
    return false;
  }
}

function resolveTimezone(preferredTz, fallbackTz = 'UTC') {
  if (isValidTimezone(preferredTz) && preferredTz.trim() !== 'UTC') {
    return preferredTz.trim();
  }
  if (isValidTimezone(fallbackTz)) {
    return fallbackTz.trim();
  }
  if (isValidTimezone(preferredTz)) {
    return preferredTz.trim();
  }
  return 'UTC';
}

function computeElapsedSeconds(session, now = new Date()) {
  if (!session) return 0;
  if (session.status === 'COMPLETED' || session.status === 'DISCARDED') {
    return Math.max(0, Number(session.durationSeconds) || 0);
  }
  if (!session.startedAt) return Math.max(0, Number(session.durationSeconds) || 0);
  const startMs = new Date(session.startedAt).getTime();
  if (!Number.isFinite(startMs)) return 0;
  const pauseMs = session.pausedAt ? new Date(session.pausedAt).getTime() : null;
  const refMs = pauseMs && Number.isFinite(pauseMs) ? Math.max(startMs, pauseMs) : now.getTime();
  const totalPaused = Math.max(0, Number(session.totalPausedSeconds) || 0);
  return Math.max(0, Math.floor((refMs - startMs) / 1000) - totalPaused);
}

function formatLocalTimestamp(date, timezone = 'UTC') {
  if (!date) return null;
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const safeTz = isValidTimezone(timezone) ? timezone.trim() : 'UTC';
  try {
    const localDateKey = new Intl.DateTimeFormat('en-CA', {
      timeZone: safeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
    const localTime = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
    return {
      iso: d.toISOString(),
      timezone: safeTz,
      localDateKey,
      localTime,
    };
  } catch {
    return {
      iso: d.toISOString(),
      timezone: 'UTC',
      localDateKey: d.toISOString().slice(0, 10),
      localTime: d.toISOString().slice(11, 16),
    };
  }
}

function resolveSidesMultiplier(set, meta = null) {
  if (set?.sidesMultiplier === 1) return 1;
  if (set?.sidesMultiplier === 2) return 2;
  const lat = set?.laterality || meta?.laterality;
  return lat === 'UNILATERAL' ? 2 : 1;
}

function formatSession(session, exerciseMetaMap = null) {
  if (!session) return null;
  const s = session.toObject ? session.toObject({ virtuals: true }) : { ...session };
  s.elapsedSeconds = computeElapsedSeconds(s);
  s.timezone = s.timezone || 'UTC';
  if (!s.exercises && s.sets) {
    const exerciseMap = new Map();
    s.sets.forEach((set) => {
      const key = set.exerciseId ? set.exerciseId.toString() : set.exerciseName;
      if (!exerciseMap.has(key)) {
        exerciseMap.set(key, {
          exerciseId: set.exerciseId,
          exerciseName: set.exerciseName,
          laterality: set.laterality || 'BILATERAL',
          sets: [],
        });
      }
      exerciseMap.get(key).sets.push(set);
    });
    s.exercises = Array.from(exerciseMap.values());
  }
  s.exercises = (s.exercises || []).map((exercise) => {
    const exId = exercise.exerciseId ? String(exercise.exerciseId) : '';
    const meta = exerciseMetaMap instanceof Map && exId ? exerciseMetaMap.get(exId) : null;
    const resolvedLaterality =
      meta?.laterality || exercise.laterality || exercise.sets?.[0]?.laterality || 'BILATERAL';
    const resolvedCode = meta?.exerciseCode || exercise.exerciseCode || exercise.sets?.[0]?.exerciseCode || '';
    return {
      ...exercise,
      ...(resolvedCode ? { exerciseCode: resolvedCode } : {}),
      ...(meta?.primaryMuscle ? { primaryMuscle: meta.primaryMuscle } : {}),
      ...(Array.isArray(meta?.secondaryMuscles) ? { secondaryMuscles: meta.secondaryMuscles } : {}),
      ...(meta?.equipmentRequired ? { equipmentRequired: meta.equipmentRequired } : {}),
      ...(meta?.movementPattern ? { movementPattern: meta.movementPattern } : {}),
      ...(meta?.mechanics ? { mechanics: meta.mechanics } : {}),
      ...(meta?.force ? { force: meta.force } : {}),
      ...(meta?.exerciseType ? { exerciseType: meta.exerciseType } : {}),
      laterality: resolvedLaterality,
      sets: (exercise.sets || []).map((set) => ({
        ...set,
        ...(resolvedCode && !set.exerciseCode ? { exerciseCode: resolvedCode } : {}),
        reps: set.repsCompleted ?? set.reps ?? 0,
        laterality: set.laterality || resolvedLaterality,
        sidesMultiplier: resolveSidesMultiplier(set, { laterality: resolvedLaterality }),
      })),
    };
  });
  return s;
}

function getLocalWeekday(date = new Date(), timezone) {
  const parsedDate = date instanceof Date ? date : new Date(date);
  const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  const safeTimezone = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  try {
    const weekdayMap = { Sun: 7, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTimezone,
      weekday: 'short',
    }).format(safeDate);
    return weekdayMap[weekday] || safeDate.getUTCDay() || 7;
  } catch {
    return safeDate.getUTCDay() || 7;
  }
}

function getRoutineExercisesForToday(routine, date = new Date(), requestedDayNumber, timezone) {
  const schedule = routine?.schedule || [];
  if (!schedule.length) return [];

  const isoWeekday = requestedDayNumber || getLocalWeekday(date, timezone) || 7;
  const day =
    schedule.find((item) => item.dayNumber === isoWeekday && !item.isRestDay) ||
    schedule.find((item) => !item.isRestDay);

  return day?.exercises || [];
}

function createInitialWorkoutSets(routine, date = new Date(), requestedDayNumber, timezone) {
  return getRoutineExercisesForToday(routine, date, requestedDayNumber, timezone).flatMap((exercise) =>
    Array.from({ length: exercise.targetSets || 3 }, (_, index) => ({
      setId: `routine-${exercise._id || exercise.exerciseId}-${index + 1}`,
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.exerciseName,
      setNumber: index + 1,
      setType: 'WORKING',
      weightKg: 0,
      repsCompleted: exercise.targetRepsMin || 8,
      rpe: exercise.targetRpe || null,
      isCompleted: false,
    }))
  );
}

function normalizeSet(set, idx) {
  const rawType = set.setType || set.type || 'WORKING';
  const normalizedSetType = rawType === 'DROP' ? 'DROPSET' : rawType;
  const isCompleted = set.isCompleted !== false;
  const laterality = set.laterality === 'UNILATERAL' ? 'UNILATERAL' : 'BILATERAL';
  const sidesMultiplier =
    set.sidesMultiplier === 2 || set.sidesMultiplier === 1
      ? set.sidesMultiplier
      : laterality === 'UNILATERAL'
        ? 2
        : 1;
  return {
    setId: set.setId || set.id || `set-${Date.now()}-${idx}`,
    exerciseId: set.exerciseId,
    exerciseName: set.exerciseName || 'Exercise',
    setNumber: set.setNumber || idx + 1,
    setType: normalizedSetType,
    weightKg: Number(set.weightKg) || 0,
    repsCompleted: Number(set.repsCompleted ?? set.reps ?? 0),
    rpe: set.rpe !== undefined && set.rpe !== null ? Number(set.rpe) : null,
    rir: set.rir !== undefined && set.rir !== null ? Number(set.rir) : null,
    isCompleted,
    completedAt: isCompleted ? (set.completedAt ? new Date(set.completedAt) : new Date()) : null,
    laterality,
    sidesMultiplier,
  };
}

function validateSetCountLimits(sets) {
  const normalizedSets = Array.isArray(sets) ? sets : [];
  const setsPerExercise = new Map();

  for (const set of normalizedSets) {
    const exerciseId = String(set?.exerciseId ?? '');
    const count = (setsPerExercise.get(exerciseId) || 0) + 1;
    setsPerExercise.set(exerciseId, count);
    if (count > GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE) {
      throw ApiError.badRequest(
        `Anti-cheat guardrail: maximum ${GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE} sets allowed per exercise.`
      );
    }
  }
}

function bindSession(query, session) {
  return session && query && typeof query.session === 'function'
    ? query.session(session)
    : query;
}

async function validateExerciseReferences(sets, session, exerciseMetaMap = null) {
  const normalizedSets = Array.isArray(sets) ? sets : [];
  const exerciseIds = [...new Set(normalizedSets.map((set) => String(set?.exerciseId ?? '')))].filter(Boolean);
  if (exerciseIds.length === 0) return normalizedSets;

  if (exerciseIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw ApiError.badRequest('Workout sets must reference exercises in the catalogue.');
  }

  let query = ExerciseModel.find({
    _id: { $in: exerciseIds },
    isPublished: { $ne: false },
  }).select('_id exerciseCode canonicalName aliases primaryMuscle secondaryMuscles equipmentRequired movementPattern laterality mechanics force exerciseType');
  query = bindSession(query, session);
  const exercises = await query.lean();
  const byId = new Map(exercises.map((exercise) => [String(exercise._id), exercise]));

  for (const set of normalizedSets) {
    const exercise = byId.get(String(set?.exerciseId ?? ''));
    if (!exercise || !exercise.canonicalName) {
      throw ApiError.badRequest('Workout sets contain an unavailable exercise.');
    }
    const laterality = inferExerciseLaterality(exercise);
    set.exerciseName = exercise.canonicalName;
    if (exercise.exerciseCode) {
      set.exerciseCode = exercise.exerciseCode;
    }
    set.laterality = laterality;
    if (laterality === 'UNILATERAL' && set.sidesMultiplier !== 1) {
      set.sidesMultiplier = 2;
    } else if (laterality !== 'UNILATERAL') {
      set.sidesMultiplier = 1;
    }
    if (exerciseMetaMap instanceof Map) {
      exerciseMetaMap.set(String(exercise._id), { ...exercise, laterality });
    }
  }

  return normalizedSets;
}

function getCompletionTiming(workout, requestedEndedAt, now = new Date()) {
  const startedAt = new Date(workout.startedAt);
  const endedAt = requestedEndedAt ? new Date(requestedEndedAt) : now;

  if (
    Number.isNaN(startedAt.getTime()) ||
    Number.isNaN(endedAt.getTime()) ||
    endedAt < startedAt ||
    endedAt > now
  ) {
    throw ApiError.badRequest('Workout end time must be between its start time and the current time.');
  }

  const completedPauseSeconds = Math.max(0, Number(workout.totalPausedSeconds) || 0);
  const rawPauseStartedAt = workout.pausedAt ? new Date(workout.pausedAt).getTime() : null;
  const pauseStartedAt = rawPauseStartedAt && Number.isFinite(rawPauseStartedAt)
    ? Math.max(startedAt.getTime(), rawPauseStartedAt)
    : null;
  const currentPauseSeconds = pauseStartedAt && endedAt.getTime() > pauseStartedAt
    ? Math.floor((endedAt.getTime() - pauseStartedAt) / 1000)
    : 0;

  return {
    endedAt,
    durationSeconds: Math.max(
      0,
      Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000) -
        completedPauseSeconds -
        currentPauseSeconds
    ),
  };
}

function computeCompletedMetrics(sets) {
  let volume = 0;
  let workingSets = 0;
  for (const set of sets || []) {
    if (set?.isCompleted) {
      const setType = String(set.setType || set.type || 'WORKING').toUpperCase();
      if (setType === 'WARMUP') continue;
      workingSets += 1;
      const weight = Number(set.weightKg);
      const reps = Number(set.repsCompleted ?? set.reps);
      const sides = resolveSidesMultiplier(set);
      if (Number.isFinite(weight) && weight > 0 && Number.isFinite(reps) && reps > 0) {
        volume += weight * reps * sides;
      }
    }
  }
  return {
    totalVolumeKg: Math.round(Math.max(0, volume)),
    workingSetsCount: workingSets,
  };
}

function computeDetailedSessionMetrics(sets, exerciseMetaMap = null) {
  let volume = 0;
  let warmupVolume = 0;
  let workingSetsCount = 0;
  let warmupSetsCount = 0;
  let totalReps = 0;
  let warmupReps = 0;
  let unilateralSetsCount = 0;
  const exerciseIds = new Set();
  const muscles = new Set();
  const equipment = new Set();

  for (const set of sets || []) {
    if (!set?.isCompleted) continue;
    const weight = Number(set.weightKg);
    const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 0;
    const reps = Number(set.repsCompleted ?? set.reps);
    const safeReps = Number.isFinite(reps) && reps > 0 ? reps : 0;

    const exId = String(set.exerciseId || '');
    const meta = exId && exerciseMetaMap instanceof Map ? exerciseMetaMap.get(exId) : null;
    const sides = resolveSidesMultiplier(set, meta);
    const setType = String(set.setType || set.type || 'WORKING').toUpperCase();

    if (sides === 2) unilateralSetsCount += 1;
    if (setType === 'WARMUP') {
      warmupSetsCount += 1;
      warmupReps += safeReps * sides;
      if (safeWeight > 0 && safeReps > 0) {
        warmupVolume += safeWeight * safeReps * sides;
      }
    } else {
      workingSetsCount += 1;
      totalReps += safeReps * sides;
      if (safeWeight > 0 && safeReps > 0) {
        volume += safeWeight * safeReps * sides;
      }
    }

    if (exId) {
      exerciseIds.add(exId);
      if (meta) {
        if (meta.primaryMuscle) muscles.add(meta.primaryMuscle);
        (meta.secondaryMuscles || []).forEach((m) => m && muscles.add(m));
        if (meta.equipmentRequired) equipment.add(meta.equipmentRequired);
      }
    }
  }

  return {
    totalVolumeKg: Math.round(Math.max(0, volume)),
    warmupVolumeKg: Math.round(Math.max(0, warmupVolume)),
    workingSetsCount,
    warmupSetsCount,
    totalReps,
    warmupReps,
    unilateralSetsCount,
    totalExercises: exerciseIds.size,
    musclesWorked: Array.from(muscles),
    equipmentUsed: Array.from(equipment),
  };
}

function mergeConflictingSets(existingSets, incomingSets) {
  const mergedSetsMap = new Map();
  const toTimestampMs = (value) => {
    if (!value) return 0;
    const ms = new Date(value).getTime();
    return Number.isFinite(ms) ? ms : 0;
  };
  const toPlain = (s) => (s && typeof s.toObject === 'function' ? s.toObject() : { ...s });
  for (const s of existingSets || []) {
    const plain = toPlain(s);
    mergedSetsMap.set(plain.setId, plain);
  }
  for (const rawClientSet of incomingSets || []) {
    const clientSet = toPlain(rawClientSet);
    const serverSet = mergedSetsMap.get(clientSet.setId);
    if (!serverSet) {
      mergedSetsMap.set(clientSet.setId, clientSet);
      continue;
    }
    const clientCompletedAt = toTimestampMs(clientSet.completedAt);
    const serverCompletedAt = toTimestampMs(serverSet.completedAt);
    if (clientSet.isCompleted && (!serverSet.isCompleted || clientCompletedAt >= serverCompletedAt)) {
      mergedSetsMap.set(clientSet.setId, { ...serverSet, ...clientSet });
    } else if (!serverSet.isCompleted) {
      mergedSetsMap.set(clientSet.setId, { ...serverSet, ...clientSet });
    }
  }
  return Array.from(mergedSetsMap.values());
}

module.exports = {
  isValidTimezone,
  resolveTimezone,
  computeElapsedSeconds,
  formatLocalTimestamp,
  resolveSidesMultiplier,
  formatSession,
  getLocalWeekday,
  getRoutineExercisesForToday,
  createInitialWorkoutSets,
  normalizeSet,
  validateSetCountLimits,
  bindSession,
  validateExerciseReferences,
  getCompletionTiming,
  computeCompletedMetrics,
  computeDetailedSessionMetrics,
  mergeConflictingSets,
};
