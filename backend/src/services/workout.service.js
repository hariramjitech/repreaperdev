const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const { ProfileModel } = require('../models/profile.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { PersonalRecordModel } = require('../models/personalRecord.model');
const { SocialPostModel } = require('../models/socialPost.model');
const { CompetitionSubmissionModel } = require('../models/competitionSubmission.model');
const { ExerciseModel } = require('../models/exercise.model');
const {
  GUARDRAIL_CONSTANTS,
  calculateSessionXp,
  calculateLevelFromXp,
  getRankForXp,
  calculateBloodLevelFromBlood,
  MAX_XP,
} = require('../constants/ranks.constants');
const {
  evaluateSessionPersonalRecords,
  recomputeAffectedPersonalRecords,
  calculateEstimated1RM,
} = require('./personalRecord.service');
const { awardProgressionXp } = require('./progression.service');
const { evaluateQuestsFromWorkout } = require('./quest.service');
const ApiError = require('../utils/ApiError');
const mongoose = require('mongoose');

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
  const safeTimezone = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  try {
    const weekdayMap = { Sun: 7, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTimezone,
      weekday: 'short',
    }).format(date);
    return weekdayMap[weekday] || date.getUTCDay() || 7;
  } catch {
    return date.getUTCDay() || 7;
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
      throw ApiError.notFound('Workout routine not found. Refresh your routine list and try again.');
    }

    const profileForTz = await ProfileModel.findOne({ userId }).select('timezone').lean();
    const athleteTimezone = profileForTz?.timezone || 'UTC';
    initialSets = createInitialWorkoutSets(routine, new Date(), data.routineDayNumber, athleteTimezone);
    if (routine._id && mongoose.isValidObjectId(routine._id)) {
      resolvedRoutineId = routine._id;
    }
  }

  try {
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
  } catch (error) {
    if (error.code !== 11000) throw error;

    const existingByKey = data.idempotencyKey
      ? await WorkoutSessionModel.findOne({ userId, idempotencyKey: data.idempotencyKey })
      : null;
    if (existingByKey) return formatSession(existingByKey);

    const existing = await WorkoutSessionModel.findOne({ userId, status: 'IN_PROGRESS' });
    if (existing) return formatSession(existing);
    throw error;
  }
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

async function pauseWorkout(workoutId, userId) {
  const workout = await WorkoutSessionModel.findOne({ _id: workoutId, userId });
  if (!workout) throw ApiError.notFound('Workout session not found');
  if (workout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Only an in-progress workout can be paused.');
  }
  if (!workout.pausedAt) {
    workout.pausedAt = new Date();
    await workout.save();
  }
  return formatSession(workout);
}

async function resumeWorkout(workoutId, userId) {
  const workout = await WorkoutSessionModel.findOne({ _id: workoutId, userId });
  if (!workout) throw ApiError.notFound('Workout session not found');
  if (workout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Only an in-progress workout can be resumed.');
  }
  if (workout.pausedAt) {
    workout.totalPausedSeconds =
      (Number(workout.totalPausedSeconds) || 0) +
      Math.max(0, Math.floor((Date.now() - new Date(workout.pausedAt).getTime()) / 1000));
    workout.pausedAt = null;
    await workout.save();
  }
  return formatSession(workout);
}

/**
 * Syncs/updates sets in an in-progress session (optimistic autosave).
 */
async function syncWorkoutSets(workoutId, userId, sets, expectedRevision) {
  const existingWorkout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  });

  if (!existingWorkout) {
    throw ApiError.notFound('Workout session not found');
  }

  if (existingWorkout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Cannot modify a completed or discarded workout session');
  }

  const currentRevision = existingWorkout.revision || 1;
  if (currentRevision !== expectedRevision) {
    throw ApiError.conflict('Workout changed on another device. Reload before saving.', 'WORKOUT_REVISION_CONFLICT');
  }

  const normalizedSets = await validateExerciseReferences((sets || []).map(normalizeSet));
  validateSetCountLimits(normalizedSets);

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

  const workout = await WorkoutSessionModel.findOneAndUpdate(
    {
      _id: workoutId,
      userId,
      status: 'IN_PROGRESS',
      revision: expectedRevision === 1 ? { $in: [1, null] } : expectedRevision,
    },
    {
      $set: {
        sets: normalizedSets,
        totalVolumeKg: Math.round(volume),
        totalSetsCount: workingSets,
        revision: expectedRevision + 1,
      },
    },
    { new: true, runValidators: true }
  );
  if (!workout) {
    throw ApiError.conflict('Workout changed on another device. Reload before saving.', 'WORKOUT_REVISION_CONFLICT');
  }

  return formatSession(workout);
}

/**
 * Completes a workout session with strict anti-cheat velocity checks.
 */
async function completeWorkout(workoutId, userId, data) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await completeWorkoutInTransaction(workoutId, userId, data, session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

async function completeWorkoutInTransaction(workoutId, userId, data, session) {
  const workout = await bindSession(WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  }), session);

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  // Idempotency: if already completed, return safely
  if (workout.status === 'COMPLETED') {
    return {
      ...(workout.completionResult || {}),
      workout: formatSession(workout),
      isAlreadyCompleted: true,
      message: workout.completionResult?.message || 'Workout already finalized.',
    };
  }
  if (workout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Cannot complete a discarded workout session');
  }

  // Apply final sets if provided in completion payload
  if (data.sets && Array.isArray(data.sets)) {
    workout.sets = data.sets.map(normalizeSet);
  }

  const resolvedSets = Array.isArray(workout.sets) ? workout.sets : [];
  workout.sets = resolvedSets;
  await validateExerciseReferences(workout.sets, session);
  validateSetCountLimits(workout.sets);

  const { endedAt, durationSeconds } = getCompletionTiming(workout, data.endedAt);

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

  if (data.title !== undefined) workout.title = data.title;
  workout.endedAt = endedAt;
  workout.durationSeconds = durationSeconds;
  workout.pausedAt = null;
  workout.totalVolumeKg = Math.round(totalVolume);
  workout.totalSetsCount = workingSetsCount;
  if (data.perceivedRpe !== undefined) workout.perceivedRpe = data.perceivedRpe;
  if (data.notes !== undefined) workout.notes = data.notes;
  if (data.idempotencyKey) workout.idempotencyKey = data.idempotencyKey;

  // ── TRIGGER PR DETECTION & PROGRESSION REWARDS ──
  const newPrs = await evaluateSessionPersonalRecords(userId, workout._id, workout.sets, session);

  await evaluateQuestsFromWorkout(userId, workout, session);

  const sessionXp = calculateSessionXp({
    completedWorkingSets: workingSetsCount,
    avgRpe: workout.perceivedRpe || 8,
    newPrCount: newPrs.length,
  });

  const profileForTz = await bindSession(ProfileModel.findOne({ userId }).select('timezone'), session).lean();
  const athleteTimezone = profileForTz?.timezone || 'UTC';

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
    timezone: athleteTimezone,
    session,
  });
  workout.status = 'COMPLETED';
  workout.xpAwarded = progressionResult.xpGranted;
  workout.completionResult = {
    newPersonalRecords: newPrs,
    progression: progressionResult,
    xpAwarded: progressionResult.xpGranted,
    bloodAwarded: progressionResult.bloodGranted,
    newXp: progressionResult.newTotalXp,
    newBlood: progressionResult.newTotalBlood,
    level: progressionResult.newLevel ?? progressionResult.currentLevel,
    rank: progressionResult.newRank ?? progressionResult.reaperRank,
    bloodLevel: progressionResult.bloodLevel,
    bloodRank: progressionResult.bloodRank,
    isXpMaxed: progressionResult.isXpMaxed,
    prCount: newPrs.length,
    message: 'Workout completed, PRs checked, and XP awarded successfully.',
  };
  await workout.save({ session });

  return {
    workout: formatSession(workout),
    isAlreadyCompleted: false,
    ...workout.completionResult,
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

  if (workout.status === 'DISCARDED') {
    return { success: true, message: 'Workout session already discarded.' };
  }
  if (workout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Cannot discard a completed workout session');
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

/**
 * Updates a workout session (title, notes, perceivedRpe, durationSeconds, sets).
 * If the workout was already COMPLETED and sets or RPE are updated,
 * recalculates volume, PRs, and adjusts XP via an immutable correction ledger
 * entry — enforcing daily caps, Blood conversion, and balance snapshots.
 */
async function updateWorkout(workoutId, userId, data) {
  // ── Phase 1: load & validate (outside transaction — read-only) ──
  const workout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  });

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  if (workout.status === 'DISCARDED') {
    throw ApiError.badRequest('Cannot edit a discarded workout session');
  }

  if (data.title !== undefined) workout.title = data.title;
  if (data.notes !== undefined) workout.notes = data.notes;
  if (data.perceivedRpe !== undefined) workout.perceivedRpe = data.perceivedRpe;
  if (data.durationSeconds !== undefined) workout.durationSeconds = data.durationSeconds;

  let setsChanged = false;
  if (data.sets && Array.isArray(data.sets)) {
    setsChanged = true;
    const normalizedSets = await validateExerciseReferences(data.sets.map(normalizeSet));
    validateSetCountLimits(normalizedSets);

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
  }

  workout.revision = (workout.revision || 1) + 1;

  // ── Phase 2: XP correction for COMPLETED sessions ──
  // Uses a transaction so ledger entry + profile save are atomic.
  if (workout.status === 'COMPLETED' && (setsChanged || data.perceivedRpe !== undefined)) {
    const mongoSession = await mongoose.startSession();
    try {
      await mongoSession.withTransaction(async () => {
        const sessionPrs = await recomputeAffectedPersonalRecords(userId, workout, {
          currentWorkout: workout,
        });

        const newSessionXp = calculateSessionXp({
          completedWorkingSets: workout.totalSetsCount,
          avgRpe: workout.perceivedRpe || 8,
          newPrCount: sessionPrs.length,
        });

        const oldXp = workout.xpAwarded || 0;
        const xpDiff = newSessionXp - oldXp;

        if (xpDiff !== 0) {
          // Unique key so this correction can never be double-applied.
          const correctionEventKey = `evt_WORKOUT_EDIT_${workout._id}_${Date.now()}`;

          if (xpDiff > 0) {
            // ── POSITIVE correction: route through awardProgressionXp so that
            //    daily caps, Blood conversion, and balance snapshots are enforced.
            //    Use a fresh ObjectId as sourceId so each edit gets a unique
            //    eventKey (evt_WORKOUT_EDIT_CORRECTION_<newId>) and multiple
            //    corrections on the same workout never collide on the unique index. ──
            const correctionSourceId = new mongoose.Types.ObjectId();
            await awardProgressionXp({
              userId,
              sourceType: 'WORKOUT_EDIT_CORRECTION',
              sourceId: correctionSourceId,
              xpDelta: xpDiff,
              metadata: {
                workoutId: workout._id.toString(),
                workoutTitle: workout.title,
                totalVolumeKg: workout.totalVolumeKg,
                totalSetsCount: workout.totalSetsCount,
                durationSeconds: workout.durationSeconds,
                perceivedRpe: workout.perceivedRpe,
                newPrsCount: sessionPrs.length,
                oldXpAwarded: oldXp,
                newXpCalculated: newSessionXp,
                correctionEventKey,
                editedAt: new Date().toISOString(),
              },
              session: mongoSession,
            });
          } else {
            // ── NEGATIVE correction: subtract XP (never penalise beyond 0),
            //    write an immutable correction ledger entry with a negative xpDelta. ──
            const profile = await bindSession(ProfileModel.findOne({ userId }), mongoSession);
            if (profile) {
              const prevXp = profile.totalXp || 0;
              const cappedDiff = Math.max(-prevXp, xpDiff); // never below 0
              const newTotalXp = prevXp + cappedDiff; // prevXp - |diff|

              const levelData = calculateLevelFromXp(newTotalXp);
              const rankData = getRankForXp(newTotalXp);

              // Write immutable correction ledger entry (negative xpDelta).
              await ProgressionLedgerModel.create([{
                userId,
                eventKey: correctionEventKey,
                sourceType: 'WORKOUT_EDIT_CORRECTION',
                sourceId: workout._id,
                xpDelta: cappedDiff,          // negative value
                balanceSnapshot: newTotalXp,
                bloodDelta: 0,
                bloodSnapshot: profile.blood || 0,
                metadata: {
                  workoutTitle: workout.title,
                  totalVolumeKg: workout.totalVolumeKg,
                  totalSetsCount: workout.totalSetsCount,
                  durationSeconds: workout.durationSeconds,
                  perceivedRpe: workout.perceivedRpe,
                  newPrsCount: sessionPrs.length,
                  oldXpAwarded: oldXp,
                  newXpCalculated: newSessionXp,
                  editedAt: new Date().toISOString(),
                },
              }], { session: mongoSession });

              profile.totalXp = newTotalXp;
              profile.currentLevel = levelData.level;
              profile.reaperRank = rankData.id;
              profile.isXpMaxed = newTotalXp >= MAX_XP;
              // Keep Blood consistent: if XP drops below MAX_XP, clear isXpMaxed.
              if (newTotalXp < MAX_XP) {
                profile.isXpMaxed = false;
              }
              await profile.save({ session: mongoSession });
            }
          }
        }

        workout.xpAwarded = newSessionXp;
        if (workout.completionResult) {
          workout.completionResult.newPersonalRecords = sessionPrs;
          workout.completionResult.xpAwarded = newSessionXp;
        }

        await workout.save({ session: mongoSession });
      });
    } finally {
      await mongoSession.endSession();
    }

    return formatSession(workout);
  }

  // ── Non-XP-affecting edit (IN_PROGRESS or no RPE/set change on COMPLETED) ──
  await workout.save();
  return formatSession(workout);
}

/**
 * Permanently deletes a workout session and reverts all related data:
 * 1. Progression ledger entries & profile XP/blood awarded by this session.
 * 2. Personal records achieved in this session (reverts to previous best or removes).
 * 3. Related social posts.
 * 4. Related competition submissions.
 */
async function deleteWorkout(workoutId, userId) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await deleteWorkoutInTransaction(workoutId, userId, session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

async function deleteWorkoutInTransaction(workoutId, userId, session) {
  const workout = await bindSession(WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  }), session);

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  // 1. Revert XP and Blood from Progression Ledger & Profile
  const ledgerQuery = bindSession(ProgressionLedgerModel.find({
    userId,
    $or: [
      { sourceId: workout._id },
      { eventKey: `evt_WORKOUT_COMPLETE_${workout._id}` },
    ],
  }), session);
  const ledgerEntries = await ledgerQuery;

  let totalXpToRevert = 0;
  let totalBloodToRevert = 0;

  for (const entry of ledgerEntries) {
    totalXpToRevert += entry.xpDelta || 0;
    totalBloodToRevert += entry.bloodDelta || 0;
  }

  if (totalXpToRevert === 0 && (workout.xpAwarded || 0) > 0) {
    totalXpToRevert = workout.xpAwarded;
  }

  const profile = await bindSession(ProfileModel.findOne({ userId }), session);
  if (profile && (totalXpToRevert > 0 || totalBloodToRevert > 0)) {
    const newTotalXp = Math.max(0, (profile.totalXp || 0) - totalXpToRevert);
    const newBlood = Math.max(0, (profile.blood || 0) - totalBloodToRevert);

    const levelData = calculateLevelFromXp(newTotalXp);
    const rankData = getRankForXp(newTotalXp);
    const bloodData = calculateBloodLevelFromBlood(newBlood);

    profile.totalXp = newTotalXp;
    profile.currentLevel = levelData.level;
    profile.reaperRank = rankData.id;
    profile.blood = newBlood;
    profile.bloodLevel = bloodData.bloodLevel;
    profile.bloodRank = bloodData.bloodRankId;
    profile.isXpMaxed = newTotalXp >= MAX_XP;
    await profile.save({ session });
  }

  // Delete all progression ledger records for this workout session
  await ProgressionLedgerModel.deleteMany({
    userId,
    $or: [
      { sourceId: workout._id },
      { eventKey: `evt_WORKOUT_COMPLETE_${workout._id}` },
    ],
  }, { session });

  // 2. Revert or remove Personal Records achieved in this session
  await recomputeAffectedPersonalRecords(userId, workout._id, {
    session,
    excludeWorkoutId: workout._id,
  });

  // 3. Delete related social posts and competition submissions
  await SocialPostModel.deleteMany({ userId, workoutSessionId: workout._id }, { session });
  await CompetitionSubmissionModel.deleteMany({ userId, workoutSessionId: workout._id }, { session });

  // 4. Rebuild balance snapshots on remaining ledger entries (after the deleted workout's entries are gone)
  const remainingLedger = await ProgressionLedgerModel.find({ userId })
    .sort({ createdAt: 1 })
    .session(session);

  let runningXp = 0;
  let runningBlood = 0;
  for (const entry of remainingLedger) {
    runningXp = Math.max(0, runningXp + (entry.xpDelta || 0));
    runningBlood = Math.max(0, runningBlood + (entry.bloodDelta || 0));
    await ProgressionLedgerModel.updateOne(
      { _id: entry._id },
      { $set: { balanceSnapshot: runningXp, bloodSnapshot: runningBlood } },
      { session }
    );
  }

  // 5. Delete the workout session itself
  await WorkoutSessionModel.deleteOne({ _id: workout._id, userId }, { session });

  return {
    success: true,
    message: 'Workout session and all associated progression, ledger records, PRs, and data permanently deleted.',
    deletedWorkoutId: workout._id,
    revertedXp: totalXpToRevert,
    revertedBlood: totalBloodToRevert,
  };
}

module.exports = {
  formatSession,
  validateSetCountLimits,
  validateExerciseReferences,
  getCompletionTiming,
  getRoutineExercisesForToday,
  createInitialWorkoutSets,
  startWorkout,
  getActiveSession,
  pauseWorkout,
  resumeWorkout,
  syncWorkoutSets,
  completeWorkout,
  discardWorkout,
  getWorkoutHistory,
  getWorkoutById,
  updateWorkout,
  deleteWorkout,
};
