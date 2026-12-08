const mongoose = require('mongoose');
const { ExerciseModel } = require('../../models/exercise.model');
const { GUARDRAIL_CONSTANTS } = require('../../constants/ranks.constants');
const ApiError = require('../../utils/ApiError');

function formatSession(session) {
  if (!session) return null;
  const s = session.toObject ? session.toObject({ virtuals: true }) : { ...session };
  if (!s.exercises && s.sets) {
    const exerciseMap = new Map();
    s.sets.forEach((set) => {
      const key = set.exerciseId ? set.exerciseId.toString() : set.exerciseName;
      if (!exerciseMap.has(key)) {
        exerciseMap.set(key, {
          exerciseId: set.exerciseId,
          exerciseName: set.exerciseName,
          sets: [],
        });
      }
      exerciseMap.get(key).sets.push(set);
    });
    s.exercises = Array.from(exerciseMap.values());
  }
  s.exercises = (s.exercises || []).map((exercise) => ({
    ...exercise,
    sets: (exercise.sets || []).map((set) => ({
      ...set,
      reps: set.repsCompleted ?? set.reps ?? 0,
    })),
  }));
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

async function validateExerciseReferences(sets, session) {
  const normalizedSets = Array.isArray(sets) ? sets : [];
  const exerciseIds = [...new Set(normalizedSets.map((set) => String(set?.exerciseId ?? '')))].filter(Boolean);
  if (exerciseIds.length === 0) return normalizedSets;

  if (exerciseIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw ApiError.badRequest('Workout sets must reference exercises in the catalogue.');
  }

  let query = ExerciseModel.find({
    _id: { $in: exerciseIds },
    isPublished: { $ne: false },
  }).select('_id canonicalName');
  query = bindSession(query, session);
  const exercises = await query.lean();
  const canonicalNames = new Map(exercises.map((exercise) => [String(exercise._id), exercise.canonicalName]));

  for (const set of normalizedSets) {
    const canonicalName = canonicalNames.get(String(set?.exerciseId ?? ''));
    if (!canonicalName) {
      throw ApiError.badRequest('Workout sets contain an unavailable exercise.');
    }
    set.exerciseName = canonicalName;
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
  const pauseStartedAt = workout.pausedAt ? new Date(workout.pausedAt).getTime() : null;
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
      const weight = Number(set.weightKg);
      const reps = Number(set.repsCompleted);
      if (Number.isFinite(weight) && weight > 0 && Number.isFinite(reps) && reps > 0) {
        volume += weight * reps;
      }
      if (set.setType !== 'WARMUP') {
        workingSets += 1;
      }
    }
  }
  return {
    totalVolumeKg: Math.round(volume),
    workingSetsCount: workingSets,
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
  mergeConflictingSets,
};
