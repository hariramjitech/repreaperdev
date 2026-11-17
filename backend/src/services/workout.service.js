const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const { GUARDRAIL_CONSTANTS, calculateSessionXp } = require('../constants/ranks.constants');
const { evaluateSessionPersonalRecords } = require('./personalRecord.service');
const { awardProgressionXp } = require('./progression.service');
const { evaluateQuestsFromWorkout } = require('./quest.service');
const ApiError = require('../utils/ApiError');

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

function getRoutineExercisesForToday(routine, date = new Date(), requestedDayNumber) {
  const schedule = routine?.schedule || [];
  if (!schedule.length) return [];

  const isoWeekday = requestedDayNumber || date.getUTCDay() || 7;
  const day =
    schedule.find((item) => item.dayNumber === isoWeekday && !item.isRestDay) ||
    schedule.find((item) => !item.isRestDay);

  return day?.exercises || [];
}

function createInitialWorkoutSets(routine, date = new Date(), requestedDayNumber) {
  return getRoutineExercisesForToday(routine, date, requestedDayNumber).flatMap((exercise) =>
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
  return {
    setId: set.setId || set.id || `set-${Date.now()}-${idx}`,
    exerciseId: set.exerciseId,
    exerciseName: set.exerciseName || 'Exercise',
    setNumber: set.setNumber || idx + 1,
    setType: set.setType || (set.type === 'WARMUP' ? 'WARMUP' : 'WORKING'),
    weightKg: Number(set.weightKg) || 0,
    repsCompleted: Number(set.repsCompleted ?? set.reps ?? 0),
    rpe: set.rpe !== undefined && set.rpe !== null ? Number(set.rpe) : null,
    rir: set.rir !== undefined && set.rir !== null ? Number(set.rir) : null,
    isCompleted: set.isCompleted !== false,
    completedAt: set.completedAt ? new Date(set.completedAt) : new Date(),
  };
}

/**
 * Starts a new workout session or returns existing if idempotency key matches.
 */
async function startWorkout(userId, data) {
  if (data.idempotencyKey) {
    const existing = await WorkoutSessionModel.findOne({
      userId,
      idempotencyKey: data.idempotencyKey,
    });
    if (existing) {
      return formatSession(existing);
    }
  }

  // Check if user already has an active in-progress session
  const activeSession = await WorkoutSessionModel.findOne({
    userId,
    status: 'IN_PROGRESS',
  });

  if (activeSession) {
    // Return existing in-progress workout so client can resume seamlessly
    return formatSession(activeSession);
  }

  let initialSets = [];
  let resolvedRoutineId = null;

  if (data.routineId) {
    let routine = null;
    if (mongoose.isValidObjectId(data.routineId)) {
      routine = await WorkoutRoutineModel.findOne({
        _id: data.routineId,
        isArchived: false,
        $or: [{ userId }, { isTemplate: true }],
      }).lean();
    } else {
      routine = await WorkoutRoutineModel.findOne({
        name: { $regex: new RegExp(data.routineId.replace(/[-_]/g, ' '), 'i') },
        isTemplate: true,
        isArchived: false,
      }).lean();
    }

    if (!routine) {
      const routinesSeedData = require('../seeds/routines.seed.data');
      routine = routinesSeedData.find(
        (r) =>
          r._id === data.routineId ||
          r.name.toLowerCase().includes(data.routineId.toLowerCase())
      );
    }

    if (routine) {
      initialSets = createInitialWorkoutSets(routine, new Date(), data.routineDayNumber);
      if (routine._id && mongoose.isValidObjectId(routine._id)) {
        resolvedRoutineId = routine._id;
      }
    }
  }

  const workout = await WorkoutSessionModel.create({
    userId,
    routineId: resolvedRoutineId,
    title: data.title,
    notes: data.notes || '',
    idempotencyKey: data.idempotencyKey || undefined,
    status: 'IN_PROGRESS',
    startedAt: new Date(),
    sets: initialSets,
  });

  return formatSession(workout);
}

/**
 * Gets the current active in-progress session for the athlete.
 */
async function getActiveSession(userId) {
  const session = await WorkoutSessionModel.findOne({
    userId,
    status: 'IN_PROGRESS',
  }).lean();

  return formatSession(session);
}

/**
 * Syncs/updates sets in an in-progress session (optimistic autosave).
 */
async function syncWorkoutSets(workoutId, userId, sets) {
  const workout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  });

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  if (workout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Cannot modify a completed or discarded workout session');
  }

  const normalizedSets = (sets || []).map(normalizeSet);

  // Validate per-exercise set limits
  const setsPerExercise = {};
  for (const set of normalizedSets) {
    setsPerExercise[set.exerciseId] = (setsPerExercise[set.exerciseId] || 0) + 1;
    if (setsPerExercise[set.exerciseId] > GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE) {
      throw ApiError.badRequest(
        `Anti-cheat guardrail: maximum ${GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE} sets allowed per exercise.`
      );
    }
  }

  // Calculate live volume and working sets count
  let volume = 0;
  let workingSets = 0;
  for (const set of normalizedSets) {
    if (set.isCompleted) {
      volume += (set.weightKg || 0) * (set.repsCompleted || 0);
      if (set.setType !== 'WARMUP') {
        workingSets++;
      }
    }
  }

  workout.sets = normalizedSets;
  workout.totalVolumeKg = Math.round(volume);
  workout.totalSetsCount = workingSets;
  workout.revision = (workout.revision || 1) + 1;

  await workout.save();
  return formatSession(workout);
}

/**
 * Completes a workout session with strict anti-cheat velocity checks.
 */
async function completeWorkout(workoutId, userId, data) {
  const workout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  });

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  // Idempotency: if already completed, return safely
  if (workout.status === 'COMPLETED') {
    return {
      workout: formatSession(workout),
      isAlreadyCompleted: true,
      message: 'Workout already finalized.',
    };
  }

  // Apply final sets if provided in completion payload
  if (data.sets && Array.isArray(data.sets)) {
    workout.sets = data.sets.map(normalizeSet);
  }

  const endedAt = data.endedAt ? new Date(data.endedAt) : new Date();
  const durationSeconds =
    data.durationSeconds !== undefined
      ? data.durationSeconds
      : Math.max(0, Math.floor((endedAt.getTime() - new Date(workout.startedAt).getTime()) / 1000));

  // Count valid working sets
  let totalVolume = 0;
  let workingSetsCount = 0;

  for (const set of workout.sets) {
    if (set.isCompleted) {
      totalVolume += (set.weightKg || 0) * (set.repsCompleted || 0);
      if (set.setType !== 'WARMUP') {
        workingSetsCount++;
      }
    }
  }

  // ── ANTI-CHEAT VELOCITY GUARDRAIL ──
  // If session duration < 180 seconds and claims > 3 sets, reject as bot/spoof
  if (
    durationSeconds < GUARDRAIL_CONSTANTS.MIN_SESSION_DURATION_SECONDS &&
    workingSetsCount > GUARDRAIL_CONSTANTS.MAX_SETS_FOR_SHORT_SESSION
  ) {
    throw ApiError.badRequest(
      'Anti-cheat flag: Unrealistic submission velocity. A multi-set workout cannot be completed in under 3 minutes.',
      [],
      'SUSPICIOUS_VELOCITY'
    );
  }

  workout.status = 'COMPLETED';
  if (data.title !== undefined) workout.title = data.title;
  workout.endedAt = endedAt;
  workout.durationSeconds = durationSeconds;
  workout.totalVolumeKg = Math.round(totalVolume);
  workout.totalSetsCount = workingSetsCount;
  if (data.perceivedRpe !== undefined) workout.perceivedRpe = data.perceivedRpe;
  if (data.notes !== undefined) workout.notes = data.notes;
  if (data.idempotencyKey) workout.idempotencyKey = data.idempotencyKey;

  await workout.save();

  // ── TRIGGER PR DETECTION & PROGRESSION REWARDS ──
  const newPrs = await evaluateSessionPersonalRecords(userId, workout._id, workout.sets);

  // Evaluate daily quests
  try {
    await evaluateQuestsFromWorkout(userId, workout);
  } catch (questErr) {
    console.warn('[Quest] Failed to auto-evaluate daily quests:', questErr.message);
  }

  const sessionXp = calculateSessionXp({
    completedWorkingSets: workingSetsCount,
    avgRpe: workout.perceivedRpe || 8,
    newPrCount: newPrs.length,
  });

  const progressionResult = await awardProgressionXp({
    userId,
    sourceType: 'WORKOUT_COMPLETE',
    sourceId: workout._id,
    xpDelta: sessionXp,
    metadata: {
      workoutTitle: workout.title,
      totalVolumeKg: workout.totalVolumeKg,
      totalSetsCount: workout.totalSetsCount,
      durationSeconds: workout.durationSeconds,
      perceivedRpe: workout.perceivedRpe,
      newPrsCount: newPrs.length,
    },
  });
  workout.xpAwarded = progressionResult.xpAwarded;
  await workout.save();

  return {
    workout: formatSession(workout),
    isAlreadyCompleted: false,
    newPersonalRecords: newPrs,
    progression: progressionResult,
    xpAwarded: progressionResult.xpAwarded,
    bloodAwarded: progressionResult.bloodAwarded,
    newXp: progressionResult.newXp,
    newBlood: progressionResult.newBlood,
    level: progressionResult.level,
    rank: progressionResult.rank,
    bloodLevel: progressionResult.bloodLevel,
    bloodRank: progressionResult.bloodRank,
    isXpMaxed: progressionResult.isXpMaxed,
    prCount: newPrs.length,
    message: 'Workout completed, PRs checked, and XP awarded successfully.',
  };
}

/**
 * Discards an in-progress workout without recording progression.
 */
async function discardWorkout(workoutId, userId) {
  const workout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  });

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  workout.status = 'DISCARDED';
  await workout.save();

  return { success: true, message: 'Workout session discarded.' };
}

/**
 * Retrieves workout history with pagination.
 */
async function getWorkoutHistory(userId, query = {}) {
  const { page = 1, limit = 20, status = 'COMPLETED' } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

  const filter = { userId };
  if (status) filter.status = status;

  const [workouts, total] = await Promise.all([
    WorkoutSessionModel.find(filter)
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    WorkoutSessionModel.countDocuments(filter),
  ]);

  return {
    workouts: workouts.map(formatSession),
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + workouts.length < total,
    },
  };
}

/**
 * Retrieves workout session details with ownership check.
 */
async function getWorkoutById(workoutId, userId) {
  const workout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  }).lean();

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  return formatSession(workout);
}

module.exports = {
  formatSession,
  getRoutineExercisesForToday,
  createInitialWorkoutSets,
  startWorkout,
  getActiveSession,
  syncWorkoutSets,
  completeWorkout,
  discardWorkout,
  getWorkoutHistory,
  getWorkoutById,
};
