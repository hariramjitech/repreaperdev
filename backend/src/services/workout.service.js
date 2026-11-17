const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const { ProfileModel } = require('../models/profile.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { PersonalRecordModel } = require('../models/personalRecord.model');
const { SocialPostModel } = require('../models/socialPost.model');
const { CompetitionSubmissionModel } = require('../models/competitionSubmission.model');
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

function validateSetCountLimits(sets) {
  const setsPerExercise = new Map();

  for (const set of sets) {
    const exerciseId = String(set.exerciseId);
    const count = (setsPerExercise.get(exerciseId) || 0) + 1;
    setsPerExercise.set(exerciseId, count);
    if (count > GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE) {
      throw ApiError.badRequest(
        `Anti-cheat guardrail: maximum ${GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE} sets allowed per exercise.`
      );
    }
  }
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

  return {
    endedAt,
    durationSeconds: Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000),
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

    initialSets = createInitialWorkoutSets(routine, new Date(), data.routineDayNumber);
    if (routine._id && mongoose.isValidObjectId(routine._id)) {
      resolvedRoutineId = routine._id;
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
  workout.totalVolumeKg = Math.round(totalVolume);
  workout.totalSetsCount = workingSetsCount;
  if (data.perceivedRpe !== undefined) workout.perceivedRpe = data.perceivedRpe;
  if (data.notes !== undefined) workout.notes = data.notes;
  if (data.idempotencyKey) workout.idempotencyKey = data.idempotencyKey;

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
  await workout.save();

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
 * recalculates volume, PRs, and adjusts XP in the ledger and user profile.
 */
async function updateWorkout(workoutId, userId, data) {
  const workout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  });

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  if (data.title !== undefined) workout.title = data.title;
  if (data.notes !== undefined) workout.notes = data.notes;
  if (data.perceivedRpe !== undefined) workout.perceivedRpe = data.perceivedRpe;
  if (data.durationSeconds !== undefined) workout.durationSeconds = data.durationSeconds;
  if (workout.status === 'DISCARDED') {
    throw ApiError.badRequest('Cannot edit a discarded workout session');
  }

  let setsChanged = false;
  if (data.sets && Array.isArray(data.sets)) {
    setsChanged = true;
    const normalizedSets = data.sets.map(normalizeSet);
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

  // If workout is COMPLETED and sets or perceivedRpe changed, adjust XP & PRs
  if (workout.status === 'COMPLETED' && (setsChanged || data.perceivedRpe !== undefined)) {
    const newPrs = await evaluateSessionPersonalRecords(userId, workout._id, workout.sets);
    const newSessionXp = calculateSessionXp({
      completedWorkingSets: workout.totalSetsCount,
      avgRpe: workout.perceivedRpe || 8,
      newPrCount: newPrs.length,
    });

    const oldXp = workout.xpAwarded || 0;
    const xpDifference = newSessionXp - oldXp;

    if (xpDifference !== 0) {
      const profile = await ProfileModel.findOne({ userId });
      if (profile) {
        const newTotalXp = Math.max(0, (profile.totalXp || 0) + xpDifference);
        const levelData = calculateLevelFromXp(newTotalXp);
        const rankData = getRankForXp(newTotalXp);
        profile.totalXp = newTotalXp;
        profile.currentLevel = levelData.level;
        profile.reaperRank = rankData.id;
        profile.isXpMaxed = newTotalXp >= MAX_XP;
        await profile.save();
      }

      await ProgressionLedgerModel.findOneAndUpdate(
        {
          userId,
          $or: [
            { sourceId: workout._id },
            { eventKey: `evt_WORKOUT_COMPLETE_${workout._id}` },
          ],
        },
        {
          $set: {
            xpDelta: newSessionXp,
            metadata: {
              workoutTitle: workout.title,
              totalVolumeKg: workout.totalVolumeKg,
              totalSetsCount: workout.totalSetsCount,
              durationSeconds: workout.durationSeconds,
              perceivedRpe: workout.perceivedRpe,
              newPrsCount: newPrs.length,
              editedAt: new Date(),
            },
          },
        }
      );
      workout.xpAwarded = newSessionXp;
    }
  }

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
  const workout = await WorkoutSessionModel.findOne({
    _id: workoutId,
    userId,
  });

  if (!workout) {
    throw ApiError.notFound('Workout session not found');
  }

  // 1. Revert XP and Blood from Progression Ledger & Profile
  const ledgerEntries = await ProgressionLedgerModel.find({
    userId,
    $or: [
      { sourceId: workout._id },
      { eventKey: `evt_WORKOUT_COMPLETE_${workout._id}` },
    ],
  });

  let totalXpToRevert = 0;
  let totalBloodToRevert = 0;

  for (const entry of ledgerEntries) {
    totalXpToRevert += entry.xpDelta || 0;
    totalBloodToRevert += entry.bloodDelta || 0;
  }

  if (totalXpToRevert === 0 && (workout.xpAwarded || 0) > 0) {
    totalXpToRevert = workout.xpAwarded;
  }

  const profile = await ProfileModel.findOne({ userId });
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
    await profile.save();
  }

  // Delete all progression ledger records for this workout session
  await ProgressionLedgerModel.deleteMany({
    userId,
    $or: [
      { sourceId: workout._id },
      { eventKey: `evt_WORKOUT_COMPLETE_${workout._id}` },
    ],
  });

  // 2. Revert or remove Personal Records achieved in this session
  const prsInSession = await PersonalRecordModel.find({
    userId,
    achievedInSessionId: workout._id,
  });

  if (prsInSession.length > 0) {
    const remainingCompletedSessions = await WorkoutSessionModel.find({
      userId,
      _id: { $ne: workout._id },
      status: 'COMPLETED',
    }).sort({ startedAt: -1 }).lean();

    for (const pr of prsInSession) {
      let bestValue = 0;
      let bestReps = 1;
      let bestSessionId = null;
      let bestAchievedAt = null;

      for (const session of remainingCompletedSessions) {
        for (const set of (session.sets || [])) {
          if (!set.isCompleted || set.setType === 'WARMUP') continue;
          if (set.exerciseId && set.exerciseId.toString() === pr.exerciseId.toString()) {
            const weight = Number(set.weightKg) || 0;
            const reps = Number(set.repsCompleted ?? set.reps) || 0;
            let val = 0;
            if (pr.recordType === 'MAX_WEIGHT') {
              val = weight;
            } else if (pr.recordType === 'ESTIMATED_1RM') {
              val = calculateEstimated1RM(weight, reps);
            } else if (pr.recordType === 'MAX_VOLUME') {
              val = weight * reps;
            }

            if (val > bestValue) {
              bestValue = val;
              bestReps = reps;
              bestSessionId = session._id;
              bestAchievedAt = session.endedAt || session.startedAt || session.createdAt;
            }
          }
        }
      }

      if (bestValue > 0 && bestSessionId) {
        pr.value = bestValue;
        pr.reps = bestReps;
        pr.achievedInSessionId = bestSessionId;
        pr.achievedAt = bestAchievedAt || new Date();
        await pr.save();
      } else {
        await PersonalRecordModel.deleteOne({ _id: pr._id });
      }
    }
  }

  // 3. Delete related social posts and competition submissions
  await SocialPostModel.deleteMany({ userId, workoutSessionId: workout._id });
  await CompetitionSubmissionModel.deleteMany({ userId, workoutSessionId: workout._id });

  // 4. Delete the workout session itself
  await WorkoutSessionModel.deleteOne({ _id: workout._id, userId });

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
  getCompletionTiming,
  getRoutineExercisesForToday,
  createInitialWorkoutSets,
  startWorkout,
  getActiveSession,
  syncWorkoutSets,
  completeWorkout,
  discardWorkout,
  getWorkoutHistory,
  getWorkoutById,
  updateWorkout,
  deleteWorkout,
};
