const mongoose = require('mongoose');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const { ExerciseModel, inferExerciseLaterality } = require('../models/exercise.model');
const { ProfileModel } = require('../models/profile.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { SocialPostModel } = require('../models/socialPost.model');
const { CompetitionSubmissionModel } = require('../models/competitionSubmission.model');
const { CompetitionParticipantModel } = require('../models/competitionParticipant.model');
const { escapeRegex } = require('./exercise/exerciseSearch.helper');
const {
  GUARDRAIL_CONSTANTS,
  calculateSessionXp,
  calculateSessionXpBreakdown,
  calculateLevelFromXp,
  getRankForXp,
  calculateBloodLevelFromBlood,
  calculateParagonFromOverflow,
  MAX_XP,
  MAX_BLOOD,
} = require('../constants/ranks.constants');
const { evaluateWorkoutBadges } = require('../constants/badges.constants');
const { PersonalRecordModel } = require('../models/personalRecord.model');
const {
  evaluateSessionPersonalRecords,
  recomputeAffectedPersonalRecords,
} = require('./personalRecord.service');
const { awardProgressionXp, updateAthleteStreak, reconcileWorkoutStatsForProfile } = require('./progression.service');
const { evaluateQuestsFromWorkout } = require('./quest.service');
const { enqueueWorkoutPostProcess } = require('../queues/workoutQueue');
const ApiError = require('../utils/ApiError');
const {
  computeElapsedSeconds,
  formatSession,
  resolveTimezone,
  formatLocalTimestamp,
  getRoutineExercisesForToday,
  createInitialWorkoutSets,
  normalizeSet,
  validateSetCountLimits,
  bindSession,
  validateExerciseReferences,
  getCompletionTiming,
  computeDetailedSessionMetrics,
  mergeConflictingSets,
} = require('./workout/workoutSession.helper');
const {
  getExerciseLastPerformance,
  getProgressiveOverloadAnalytics,
} = require('./workout/workoutAnalytics.service');

async function buildExerciseMetaMapFromSessions(sessions) {
  const list = (Array.isArray(sessions) ? sessions : [sessions]).filter(Boolean);
  if (
    list.length === 0 ||
    mongoose.connection?.readyState !== 1 ||
    typeof ExerciseModel?.find !== 'function'
  ) {
    return new Map();
  }
  const ids = [
    ...new Set(
      list.flatMap((s) =>
        (s.sets || [])
          .map((set) => String(set?.exerciseId || ''))
          .filter((id) => mongoose.isValidObjectId(id))
      )
    ),
  ];
  if (ids.length === 0) return new Map();

  try {
    const docs = await ExerciseModel.find({ _id: { $in: ids } })
      .select('_id exerciseCode canonicalName primaryMuscle secondaryMuscles equipmentRequired movementPattern laterality mechanics force exerciseType')
      .lean();
    return new Map(
      (docs || []).map((doc) => [
        String(doc._id),
        { ...doc, laterality: inferExerciseLaterality(doc) },
      ])
    );
  } catch {
    return new Map();
  }
}

async function startWorkout(userId, data) {
  if (data.idempotencyKey) {
    const existingQ = WorkoutSessionModel.findOne({
      userId,
      idempotencyKey: data.idempotencyKey,
    });
    const existing = typeof existingQ?.lean === 'function' ? await existingQ.lean() : await existingQ;
    if (existing) return formatSession(existing);
  }

  if (data.replaceActive) {
    await WorkoutSessionModel.updateMany(
      { userId, status: 'IN_PROGRESS' },
      { $set: { status: 'DISCARDED', endedAt: new Date() } }
    );
  } else {
    const activeQ = WorkoutSessionModel.findOne({
      userId,
      status: 'IN_PROGRESS',
    });
    const activeSession = typeof activeQ?.lean === 'function' ? await activeQ.lean() : await activeQ;
    if (activeSession) return formatSession(activeSession);
  }

  let initialSets = [];
  let resolvedRoutineId = null;
  let routine = null;

  const profileForTz =
    mongoose.isValidObjectId(userId) && typeof ProfileModel.findOne === 'function'
      ? await ProfileModel.findOne({ userId }).select('timezone').lean().catch(() => null)
      : null;
  const athleteTimezone = resolveTimezone(data.timezone, profileForTz?.timezone || 'UTC');
  if (
    athleteTimezone !== 'UTC' &&
    profileForTz?.timezone === 'UTC' &&
    typeof ProfileModel.updateOne === 'function'
  ) {
    await ProfileModel.updateOne({ userId }, { $set: { timezone: athleteTimezone } }).catch(() => {});
  }

  if (data.routineId) {
    if (mongoose.isValidObjectId(data.routineId)) {
      routine = await WorkoutRoutineModel.findOne({
        _id: data.routineId,
        isArchived: false,
        $or: [{ userId }, { isTemplate: true }],
      }).lean();
    } else {
      routine = await WorkoutRoutineModel.findOne({
        name: { $regex: new RegExp(escapeRegex(data.routineId.replace(/[-_]/g, ' ')), 'i') },
        isTemplate: true,
        isArchived: false,
      }).lean();
    }

    if (!routine) {
      throw ApiError.notFound('Workout routine not found. Refresh your routine list and try again.');
    }

    initialSets = createInitialWorkoutSets(routine, new Date(), data.routineDayNumber, athleteTimezone);
    if (routine._id && mongoose.isValidObjectId(routine._id)) {
      resolvedRoutineId = routine._id;
    }
  }

  try {
    const resolvedIntensity = (routine && typeof routine.intensityNumber === 'number' && routine.intensityNumber > 0)
      ? routine.intensityNumber
      : (typeof data.intensityNumber === 'number' && data.intensityNumber > 0)
        ? Math.min(2.0, data.intensityNumber)
        : 1.0;

    const workout = await WorkoutSessionModel.create({
      userId,
      routineId: resolvedRoutineId,
      routineDayNumber: data.routineDayNumber || null,
      title: data.title,
      notes: data.notes || '',
      timezone: athleteTimezone,
      idempotencyKey: data.idempotencyKey || undefined,
      status: 'IN_PROGRESS',
      startedAt: new Date(),
      sets: initialSets,
      intensityNumber: resolvedIntensity,
    });

    const exerciseMetaMap = await buildExerciseMetaMapFromSessions(workout);
    return formatSession(workout, exerciseMetaMap);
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

async function getActiveSession(userId) {
  const session = await WorkoutSessionModel.findOne({
    userId,
    status: 'IN_PROGRESS',
  }).lean();
  const exerciseMetaMap = await buildExerciseMetaMapFromSessions(session);
  return formatSession(session, exerciseMetaMap);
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

async function syncWorkoutSets(workoutId, userId, sets, expectedRevision, updates = {}) {
  const existingWorkout = await WorkoutSessionModel.findOne({ _id: workoutId, userId });
  if (!existingWorkout) throw ApiError.notFound('Workout session not found');
  if (existingWorkout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Cannot modify a completed or discarded workout session');
  }

  const currentRevision = existingWorkout.revision || 1;
  let targetRevision = expectedRevision;
  const exerciseMetaMap = new Map();
  let normalizedSets = await validateExerciseReferences((sets || []).map(normalizeSet), null, exerciseMetaMap);

  if (currentRevision > expectedRevision) {
    normalizedSets = mergeConflictingSets(existingWorkout.sets, normalizedSets);
    targetRevision = currentRevision;
  } else if (expectedRevision > currentRevision + 10) {
    throw ApiError.conflict('Workout changed on another device. Reload before saving.', 'WORKOUT_REVISION_CONFLICT');
  }

  validateSetCountLimits(normalizedSets);
  const { totalVolumeKg, workingSetsCount, totalReps, totalExercises, musclesWorked, equipmentUsed } =
    computeDetailedSessionMetrics(normalizedSets, exerciseMetaMap);

  const patch = {
    sets: normalizedSets,
    totalVolumeKg,
    totalSetsCount: workingSetsCount,
    totalReps,
    totalExercises,
    musclesWorked,
    equipmentUsed,
    revision: targetRevision + 1,
  };
  if (typeof updates?.title === 'string' && updates.title.trim()) {
    patch.title = updates.title.trim();
  }
  if (typeof updates?.notes === 'string') {
    patch.notes = updates.notes.trim();
  }

  const workout = await WorkoutSessionModel.findOneAndUpdate(
    {
      _id: workoutId,
      userId,
      status: 'IN_PROGRESS',
      revision: targetRevision === 1 ? { $in: [1, null] } : targetRevision,
    },
    {
      $set: patch,
    },
    { returnDocument: 'after', runValidators: true }
  );
  if (!workout) {
    throw ApiError.conflict('Workout changed on another device. Reload before saving.', 'WORKOUT_REVISION_CONFLICT');
  }

  return formatSession(workout, exerciseMetaMap);
}

async function completeWorkout(workoutId, userId, data) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await completeWorkoutInTransaction(workoutId, userId, data, session);
    });
    if (result && !result.isAlreadyCompleted) {
      enqueueWorkoutPostProcess({
        eventType: 'WORKOUT_COMPLETED',
        userId: String(userId),
        workoutId: String(workoutId),
      }).catch(() => {});
    }
    return result;
  } finally {
    await session.endSession();
  }
}

async function completeWorkoutInTransaction(workoutId, userId, data, session) {
  const workout = await bindSession(WorkoutSessionModel.findOne({ _id: workoutId, userId }), session);
  if (!workout) throw ApiError.notFound('Workout session not found');

  if (workout.status === 'COMPLETED') {
    return {
      ...workout.completionResult,
      workout: formatSession(workout),
      isAlreadyCompleted: true,
      message: workout.completionResult?.message || 'Workout already finalized.',
    };
  }
  if (workout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Cannot complete a discarded workout session');
  }

  if (data.sets && Array.isArray(data.sets)) {
    workout.sets = data.sets.map(normalizeSet);
  }
  workout.sets = Array.isArray(workout.sets) ? workout.sets : [];
  const exerciseMetaMap = new Map();
  await validateExerciseReferences(workout.sets, session, exerciseMetaMap);
  validateSetCountLimits(workout.sets);

  const { endedAt, durationSeconds } = getCompletionTiming(workout, data.endedAt);
  const detailedMetrics = computeDetailedSessionMetrics(workout.sets, exerciseMetaMap);
  const { totalVolumeKg, workingSetsCount } = detailedMetrics;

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

  if (workout.pausedAt) {
    const pauseStartMs = new Date(workout.pausedAt).getTime();
    const startedMs = new Date(workout.startedAt).getTime();
    if (Number.isFinite(pauseStartMs) && Number.isFinite(startedMs)) {
      const effectivePauseStart = Math.max(startedMs, pauseStartMs);
      if (endedAt.getTime() > effectivePauseStart) {
        workout.totalPausedSeconds =
          (Number(workout.totalPausedSeconds) || 0) +
          Math.floor((endedAt.getTime() - effectivePauseStart) / 1000);
      }
    }
  }
  if (typeof data.title === 'string' && data.title.trim()) workout.title = data.title.trim();
  workout.endedAt = endedAt;
  workout.completedAt = endedAt;
  workout.durationSeconds = durationSeconds;
  workout.totalRestSeconds = Math.max(
    0,
    Math.min(86400, Math.round(Number(data.totalRestSeconds) || 0))
  );
  workout.pausedAt = null;
  workout.totalVolumeKg = totalVolumeKg;
  workout.totalSetsCount = workingSetsCount;
  workout.totalReps = detailedMetrics.totalReps;
  workout.totalExercises = detailedMetrics.totalExercises;
  workout.musclesWorked = detailedMetrics.musclesWorked;
  workout.equipmentUsed = detailedMetrics.equipmentUsed;

  const clientIntensity = typeof data.intensityNumber === 'number' && data.intensityNumber > 0
    ? Math.min(2.0, data.intensityNumber)
    : 1.0;
  const clientEffort = typeof data.effortMultiplier === 'number' && data.effortMultiplier > 0
    ? Math.min(2.0, data.effortMultiplier)
    : 1.0;
  const explicitIntensity = Math.max(
    clientIntensity,
    typeof workout.intensityNumber === 'number' && workout.intensityNumber > 0 ? workout.intensityNumber : 1.0,
    clientEffort
  );
  workout.intensityNumber = explicitIntensity;
  if (data.perceivedRpe !== undefined) workout.perceivedRpe = data.perceivedRpe;
  if (data.effortMultiplier !== undefined) workout.effortMultiplier = clientEffort;
  if (data.notes !== undefined) workout.notes = data.notes ?? '';
  if (data.idempotencyKey) workout.idempotencyKey = data.idempotencyKey;

  let profileForBadges = null;
  if (typeof ProfileModel.findOne === 'function') {
    const pq = bindSession(ProfileModel.findOne({ userId }), session);
    profileForBadges = pq && typeof pq.then === 'function' ? await pq : null;
  }
  const athleteTimezone = resolveTimezone(
    data.timezone,
    resolveTimezone(workout.timezone, profileForBadges?.timezone || 'UTC')
  );
  workout.timezone = athleteTimezone;
  if (
    profileForBadges &&
    (!profileForBadges.timezone || profileForBadges.timezone === 'UTC') &&
    athleteTimezone !== 'UTC'
  ) {
    profileForBadges.timezone = athleteTimezone;
    if (typeof profileForBadges.save === 'function') {
      await profileForBadges.save({ session }).catch(() => {});
    }
  }

  const newPrs = await evaluateSessionPersonalRecords(userId, workout._id, workout.sets, session);
  await evaluateQuestsFromWorkout(userId, workout, session, athleteTimezone);

  let streakResult = null;
  try {
    streakResult = await updateAthleteStreak(userId, athleteTimezone, session);
  } catch (streakErr) {
    console.warn('[Streak] Non-fatal streak update warning:', streakErr?.message);
  }

  const activeStreakDays = streakResult?.currentStreak ?? profileForBadges?.currentStreak ?? 0;

  const xpBreakdown = calculateSessionXpBreakdown({
    completedWorkingSets: workingSetsCount,
    totalReps: detailedMetrics.totalReps,
    totalVolumeKg: detailedMetrics.totalVolumeKg,
    durationSeconds,
    avgRpe: workout.perceivedRpe || 8,
    newPrCount: newPrs.length,
    effortMultiplier: data.effortMultiplier,
    intensityNumber: explicitIntensity,
    streakDays: activeStreakDays,
  });
  const sessionXp = xpBreakdown.totalXp;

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
      effortMultiplier: workout.effortMultiplier,
      intensityNumber: workout.intensityNumber,
      xpBreakdown,
    },
    timezone: athleteTimezone,
    session,
  });

  // Evaluate 42 Warrior Badges & next targets safely (supports mocked unit tests too)
  let badgeResult = { newlyUnlocked: [], sessionBadges: [], nextClosestBadges: [], totalBadgeCount: 42 };
  try {
    let completedCount = 1;
    let priorVolume = 0;
    let maxEffortCount = explicitIntensity >= 2.0 ? 1 : 0;

    if (typeof WorkoutSessionModel.aggregate === 'function') {
      const aggQ = WorkoutSessionModel.aggregate([
        { $match: { userId, status: 'COMPLETED', _id: { $ne: workout._id } } },
        {
          $group: {
            _id: null,
            completedCount: { $sum: 1 },
            priorVolume: { $sum: '$totalVolumeKg' },
            maxEffortCount: {
              $sum: {
                $cond: [
                  { $or: [{ $gte: ['$effortMultiplier', 2.0] }, { $gte: ['$intensityNumber', 2.0] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]);
      if (session && typeof aggQ?.session === 'function') aggQ.session(session);
      const aggRes = await aggQ;
      const stats = aggRes?.[0];
      completedCount = (Number(stats?.completedCount) || 0) + 1;
      priorVolume = Number(stats?.priorVolume) || 0;
      if (explicitIntensity >= 2.0) {
        maxEffortCount = (Number(stats?.maxEffortCount) || 0) + 1;
      } else {
        maxEffortCount = Number(stats?.maxEffortCount) || 0;
      }
    } else if (typeof WorkoutSessionModel.countDocuments === 'function') {
      const cq = bindSession(
        WorkoutSessionModel.countDocuments({ userId, status: 'COMPLETED', _id: { $ne: workout._id } }),
        session
      );
      completedCount = (Number(await cq) || 0) + 1;

      if (explicitIntensity >= 2.0) {
        const mq = bindSession(
          WorkoutSessionModel.countDocuments({
            userId,
            status: 'COMPLETED',
            _id: { $ne: workout._id },
            $or: [{ effortMultiplier: { $gte: 2.0 } }, { intensityNumber: { $gte: 2.0 } }],
          }),
          session
        );
        maxEffortCount = (Number(await mq) || 0) + 1;
      }
    }

    let totalPrCount = newPrs.length;
    if (typeof PersonalRecordModel?.countDocuments === 'function') {
      const prq = bindSession(PersonalRecordModel.countDocuments({ userId }), session);
      totalPrCount = Math.max(newPrs.length, Number(await prq) || 0);
    }

    const badgeProfileInput = profileForBadges
      ? {
          ...(typeof profileForBadges.toObject === 'function' ? profileForBadges.toObject() : profileForBadges),
          totalXp: progressionResult.newTotalXp,
          blood: progressionResult.newTotalBlood,
          isXpMaxed: progressionResult.isXpMaxed,
        }
      : {
          totalXp: progressionResult.newTotalXp,
          blood: progressionResult.newTotalBlood,
          isXpMaxed: progressionResult.isXpMaxed,
          badges: [],
        };

    badgeResult = evaluateWorkoutBadges({
      profile: badgeProfileInput,
      workout,
      newPrsCount: newPrs.length,
      totalCompletedWorkouts: completedCount,
      cumulativeVolumeKg: priorVolume + (Number(workout.totalVolumeKg) || 0),
      totalPrRecordsCount: totalPrCount,
      maxEffortWorkoutsCount: maxEffortCount,
      timezone: athleteTimezone,
    });

    if (badgeResult.newlyUnlocked.length > 0 && typeof ProfileModel.findOne === 'function') {
      const freshProfile = await bindSession(ProfileModel.findOne({ userId }), session);
      if (freshProfile && typeof freshProfile.save === 'function') {
        const now = new Date();
        const existing = Array.isArray(freshProfile.badges) ? freshProfile.badges : [];
        const existingIds = new Set(existing.map((b) => b.badgeId));
        const toAppend = badgeResult.newlyUnlocked
          .filter((b) => !existingIds.has(b.badgeId))
          .map((b) => ({
            badgeId: b.badgeId,
            name: b.name,
            category: b.category,
            tier: b.tier,
            unlockedAt: now,
            workoutId: workout._id,
          }));
        if (toAppend.length > 0) {
          freshProfile.badges = [...existing, ...toAppend];
          await freshProfile.save({ session });
        }
      }
    }
  } catch (badgeErr) {
    console.warn('[Badges] Non-fatal badge evaluation warning:', badgeErr?.message);
  }

  const xpCapReached = sessionXp > 0 && progressionResult.xpGranted < sessionXp;
  workout.status = 'COMPLETED';
  workout.xpAwarded = progressionResult.xpGranted;
  workout.bloodAwarded = progressionResult.bloodGranted || 0;
  workout.sessionMeta = {
    timezone: athleteTimezone,
    startedAtLocal: formatLocalTimestamp(workout.startedAt, athleteTimezone),
    endedAtLocal: formatLocalTimestamp(endedAt, athleteTimezone),
    totalPausedSeconds: Number(workout.totalPausedSeconds) || 0,
    totalRestSeconds: workout.totalRestSeconds || 0,
    workingSetsCount,
    warmupSetsCount: detailedMetrics.warmupSetsCount,
    warmupReps: detailedMetrics.warmupReps,
    warmupVolumeKg: detailedMetrics.warmupVolumeKg,
    totalReps: detailedMetrics.totalReps,
    unilateralSetsCount: detailedMetrics.unilateralSetsCount,
    totalExercises: detailedMetrics.totalExercises,
    musclesWorked: detailedMetrics.musclesWorked,
    equipmentUsed: detailedMetrics.equipmentUsed,
    xpBreakdown,
    xpCapReached,
  };
  workout.completionResult = {
    newPersonalRecords: newPrs,
    progression: progressionResult,
    xpBreakdown,
    xpAwarded: progressionResult.xpGranted,
    bloodAwarded: progressionResult.bloodGranted,
    paragonAwarded: progressionResult.paragonGranted || 0,
    xpCapReached,
    totalReps: detailedMetrics.totalReps,
    totalExercises: detailedMetrics.totalExercises,
    musclesWorked: detailedMetrics.musclesWorked,
    equipmentUsed: detailedMetrics.equipmentUsed,
    timezone: athleteTimezone,
    newXp: progressionResult.newTotalXp,
    newBlood: progressionResult.newTotalBlood,
    newParagon: progressionResult.newTotalParagon || 0,
    level: progressionResult.newLevel ?? progressionResult.currentLevel,
    rank: progressionResult.newRank ?? progressionResult.reaperRank,
    streak: streakResult || null,
    bloodLevel: progressionResult.bloodLevel,
    bloodRank: progressionResult.bloodRank,
    paragonLevel: progressionResult.paragonLevel || 0,
    isXpMaxed: progressionResult.isXpMaxed,
    isBloodMaxed: progressionResult.isBloodMaxed || false,
    prCount: newPrs.length,
    badgesUnlocked: badgeResult.newlyUnlocked,
    sessionBadges: badgeResult.sessionBadges,
    nextBadges: badgeResult.nextClosestBadges,
    totalBadgeCount: badgeResult.totalBadgeCount,
    message: xpCapReached
      ? 'Workout completed! Daily workout XP cap was reached for today.'
      : 'Workout completed, PRs checked, badges evaluated, and XP awarded successfully.',
  };
  await workout.save({ session });
  if (profileForBadges) {
    await reconcileWorkoutStatsForProfile(userId, profileForBadges, session);
  }

  return {
    workout: formatSession(workout, exerciseMetaMap),
    isAlreadyCompleted: false,
    ...workout.completionResult,
  };
}

async function discardWorkout(workoutId, userId) {
  const workout = await WorkoutSessionModel.findOne({ _id: workoutId, userId });
  if (!workout) throw ApiError.notFound('Workout session not found');
  if (workout.status === 'DISCARDED') {
    return { success: true, message: 'Workout session already discarded.' };
  }
  if (workout.status !== 'IN_PROGRESS') {
    throw ApiError.badRequest('Cannot discard a completed workout session');
  }
  const now = new Date();
  const durationSeconds = computeElapsedSeconds(workout, now);
  workout.status = 'DISCARDED';
  workout.endedAt = now;
  workout.durationSeconds = durationSeconds;
  workout.pausedAt = null;
  await workout.save();
  return { success: true, message: 'Workout session discarded.' };
}

async function getWorkoutHistory(userId, query = {}) {
  const { page = 1, limit = 20, status = 'COMPLETED' } = query;
  const take = Math.min(50, Math.max(1, Number(limit) || 20));
  const normalizedPage = Math.max(1, Number(page) || 1);
  const skip = (normalizedPage - 1) * take;

  const filter = { userId };
  if (typeof status === 'string' && status) filter.status = status;

  const [workouts, total] = await Promise.all([
    WorkoutSessionModel.find(filter).sort({ startedAt: -1 }).skip(skip).limit(take).lean(),
    WorkoutSessionModel.countDocuments(filter),
  ]);
  const exerciseMetaMap = await buildExerciseMetaMapFromSessions(workouts);

  return {
    workouts: workouts.map((w) => formatSession(w, exerciseMetaMap)),
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + workouts.length < total,
    },
    ...(status === 'COMPLETED' ? { summary: { totalCompletedWorkouts: total } } : {}),
  };
}

async function getWorkoutById(workoutId, userId) {
  const workout = await WorkoutSessionModel.findOne({ _id: workoutId, userId }).lean();
  if (!workout) throw ApiError.notFound('Workout session not found');
  const exerciseMetaMap = await buildExerciseMetaMapFromSessions(workout);
  return formatSession(workout, exerciseMetaMap);
}

async function updateWorkout(workoutId, userId, data) {
  const workout = await WorkoutSessionModel.findOne({ _id: workoutId, userId });
  if (!workout) throw ApiError.notFound('Workout session not found');
  if (workout.status === 'DISCARDED') {
    throw ApiError.badRequest('Cannot edit a discarded workout session');
  }

  if (data.title !== undefined) workout.title = data.title;
  if (data.notes !== undefined) workout.notes = data.notes;
  if (data.perceivedRpe !== undefined) workout.perceivedRpe = data.perceivedRpe;
  if (data.durationSeconds !== undefined) workout.durationSeconds = data.durationSeconds;

  let setsChanged = false;
  let exerciseMetaMap = new Map();
  if (data.sets && Array.isArray(data.sets)) {
    if (
      mongoose.connection.readyState === 1 &&
      workout.status === 'COMPLETED' &&
      typeof CompetitionSubmissionModel?.findOne === 'function'
    ) {
      const approvedSubmission = await CompetitionSubmissionModel.findOne({
        workoutSessionId: workout._id,
        status: 'APPROVED',
      }).lean();
      if (approvedSubmission) {
        throw ApiError.badRequest('Cannot edit sets of a workout that has an approved competition submission.');
      }
    }
    setsChanged = true;
    exerciseMetaMap = new Map();
    const normalizedSets = await validateExerciseReferences(data.sets.map(normalizeSet), null, exerciseMetaMap);
    validateSetCountLimits(normalizedSets);
    const detailedMetrics = computeDetailedSessionMetrics(normalizedSets, exerciseMetaMap);
    workout.sets = normalizedSets;
    workout.totalVolumeKg = detailedMetrics.totalVolumeKg;
    workout.totalSetsCount = detailedMetrics.workingSetsCount;
    workout.totalReps = detailedMetrics.totalReps;
    workout.totalExercises = detailedMetrics.totalExercises;
    workout.musclesWorked = detailedMetrics.musclesWorked;
    workout.equipmentUsed = detailedMetrics.equipmentUsed;
  }

  workout.revision = (workout.revision || 1) + 1;

  if (workout.status === 'COMPLETED' && (setsChanged || data.perceivedRpe !== undefined)) {
    const mongoSession = await mongoose.startSession();
    try {
      await mongoSession.withTransaction(async () => {
        await applyCompletedWorkoutEditInTransaction(workout, userId, mongoSession);
      });
    } finally {
      await mongoSession.endSession();
    }

    enqueueWorkoutPostProcess({
      eventType: 'WORKOUT_UPDATED',
      userId: String(userId),
      workoutId: String(workoutId),
    }).catch(() => {});

    if (exerciseMetaMap.size === 0) {
      exerciseMetaMap = await buildExerciseMetaMapFromSessions(workout);
    }
    return formatSession(workout, exerciseMetaMap);
  }

  await workout.save();
  if (exerciseMetaMap.size === 0) {
    exerciseMetaMap = await buildExerciseMetaMapFromSessions(workout);
  }
  return formatSession(workout, exerciseMetaMap);
}

async function applyCompletedWorkoutEditInTransaction(workout, userId, mongoSession) {
  const sessionPrs = await recomputeAffectedPersonalRecords(userId, workout, {
    session: mongoSession,
    currentWorkout: workout,
  });

  const xpBreakdown = calculateSessionXpBreakdown({
    completedWorkingSets: workout.totalSetsCount,
    totalReps: workout.totalReps ?? null,
    totalVolumeKg: workout.totalVolumeKg || 0,
    durationSeconds: workout.durationSeconds || 0,
    avgRpe: workout.perceivedRpe || 8,
    newPrCount: sessionPrs.length,
    effortMultiplier: workout.effortMultiplier,
    intensityNumber: workout.intensityNumber,
  });
  const newSessionXp = xpBreakdown.totalXp;

  const oldGrantedXp = workout.xpAwarded || 0;
  const oldGrantedBlood = workout.bloodAwarded || 0;
  const oldGrantedParagon = workout.completionResult?.paragonAwarded || 0;
  const oldGrantedTotal = oldGrantedXp + oldGrantedBlood + oldGrantedParagon;
  const oldUncappedXp =
    workout.completionResult?.xpBreakdown?.totalXp ??
    workout.completionResult?.xpBreakdown?.finalXp ??
    oldGrantedTotal;

  const profileQuery =
    typeof ProfileModel?.findOne === 'function' ? ProfileModel.findOne({ userId }) : null;
  let profileForTz = null;
  if (profileQuery) {
    const selectedProfileQuery =
      typeof profileQuery.select === 'function' ? profileQuery.select('timezone') : profileQuery;
    const boundProfileQuery = bindSession(selectedProfileQuery, mongoSession);
    profileForTz =
      typeof boundProfileQuery?.lean === 'function'
        ? await boundProfileQuery.lean()
        : await boundProfileQuery;
  }
  const athleteTimezone = profileForTz?.timezone || 'UTC';

  const increaseDiff = Math.max(0, newSessionXp - oldUncappedXp);
  const decreaseDiff = newSessionXp < oldGrantedTotal ? oldGrantedTotal - newSessionXp : 0;

  if (increaseDiff > 0 || decreaseDiff > 0) {
    const correctionEventKey = `evt_WORKOUT_EDIT_${workout._id}_${Date.now()}`;
    const correctionMeta = {
      workoutId: workout._id.toString(),
      workoutTitle: workout.title,
      totalVolumeKg: workout.totalVolumeKg,
      totalSetsCount: workout.totalSetsCount,
      durationSeconds: workout.durationSeconds,
      perceivedRpe: workout.perceivedRpe,
      newPrsCount: sessionPrs.length,
      oldXpAwarded: oldGrantedXp,
      oldBloodAwarded: oldGrantedBlood,
      oldParagonAwarded: oldGrantedParagon,
      oldUncappedXp,
      newXpCalculated: newSessionXp,
      correctionEventKey,
      editedAt: new Date().toISOString(),
    };

    if (increaseDiff > 0) {
      const correctionSourceId = new mongoose.Types.ObjectId();
      const awardResult = await awardProgressionXp({
        userId,
        sourceType: 'WORKOUT_EDIT_CORRECTION',
        sourceId: correctionSourceId,
        xpDelta: increaseDiff,
        metadata: correctionMeta,
        timezone: athleteTimezone,
        session: mongoSession,
      });

      workout.xpAwarded = oldGrantedXp + (awardResult?.xpGranted || 0);
      workout.bloodAwarded = oldGrantedBlood + (awardResult?.bloodGranted || 0);
      if (workout.completionResult) {
        workout.completionResult.bloodAwarded = workout.bloodAwarded;
        workout.completionResult.paragonAwarded =
          oldGrantedParagon + (awardResult?.paragonGranted || 0);
      }
    } else if (decreaseDiff > 0) {
      const profile = await bindSession(ProfileModel.findOne({ userId }), mongoSession);
      if (profile) {
        let remainingToRevert = decreaseDiff;

        let paragonDelta = 0;
        let bloodDelta = 0;
        let xpDelta = 0;

        if (oldGrantedParagon > 0 && remainingToRevert > 0) {
          const prevParagon = profile.paragonXp || 0;
          paragonDelta = -Math.min(prevParagon, oldGrantedParagon, remainingToRevert);
          remainingToRevert -= Math.abs(paragonDelta);
        }

        if (oldGrantedBlood > 0 && remainingToRevert > 0) {
          const prevBlood = profile.blood || 0;
          bloodDelta = -Math.min(prevBlood, oldGrantedBlood, remainingToRevert);
          remainingToRevert -= Math.abs(bloodDelta);
        }

        if (oldGrantedXp > 0 && remainingToRevert > 0) {
          const prevXp = profile.totalXp || 0;
          xpDelta = -Math.min(prevXp, oldGrantedXp, remainingToRevert);
          remainingToRevert -= Math.abs(xpDelta);
        }

        if (xpDelta !== 0 || bloodDelta !== 0 || paragonDelta !== 0) {
          const newTotalXp = Math.max(0, (profile.totalXp || 0) + xpDelta);
          const newBlood = Math.max(0, (profile.blood || 0) + bloodDelta);
          const newParagon = Math.max(0, (profile.paragonXp || 0) + paragonDelta);
          const levelData = calculateLevelFromXp(newTotalXp);
          const rankData = getRankForXp(newTotalXp);
          const newIsXpMaxed = newTotalXp >= MAX_XP;
          const bloodData = calculateBloodLevelFromBlood(newBlood);
          const paragonData = calculateParagonFromOverflow(newParagon);

          await ProgressionLedgerModel.create(
            [{
              userId,
              eventKey: correctionEventKey,
              sourceType: 'WORKOUT_EDIT_CORRECTION',
              sourceId: workout._id,
              xpDelta,
              balanceSnapshot: newTotalXp,
              bloodDelta,
              bloodSnapshot: newBlood,
              paragonDelta,
              paragonSnapshot: newParagon,
              metadata: correctionMeta,
            }],
            { session: mongoSession }
          );

          profile.totalXp = newTotalXp;
          profile.currentLevel = levelData.level;
          profile.reaperRank = rankData.id;
          profile.isXpMaxed = newIsXpMaxed;
          profile.blood = newBlood;
          profile.bloodLevel = newIsXpMaxed ? bloodData.bloodLevel : 0;
          profile.bloodRank = newIsXpMaxed ? bloodData.bloodRankId : 'NONE';
          profile.paragonXp = newParagon;
          profile.paragonLevel = paragonData.paragonLevel;
          await profile.save({ session: mongoSession });

          workout.xpAwarded = Math.max(0, oldGrantedXp + xpDelta);
          workout.bloodAwarded = Math.max(0, oldGrantedBlood + bloodDelta);
          if (workout.completionResult) {
            workout.completionResult.bloodAwarded = workout.bloodAwarded;
            workout.completionResult.paragonAwarded = Math.max(0, oldGrantedParagon + paragonDelta);
          }
        }
      }
    }
  }

  if (workout.completionResult) {
    workout.completionResult.newPersonalRecords = sessionPrs;
    workout.completionResult.xpAwarded = workout.xpAwarded;
    workout.completionResult.totalReps = workout.totalReps;
    workout.completionResult.totalExercises = workout.totalExercises;
    workout.completionResult.musclesWorked = workout.musclesWorked;
    workout.completionResult.equipmentUsed = workout.equipmentUsed;
    workout.completionResult.xpBreakdown = {
      ...(workout.completionResult.xpBreakdown || {}),
      ...xpBreakdown,
      finalXp: newSessionXp,
    };
    if (typeof workout.markModified === 'function') {
      workout.markModified('completionResult');
    }
  }
  await workout.save({ session: mongoSession });
  const profileForStats =
    typeof ProfileModel?.findOne === 'function'
      ? await bindSession(ProfileModel.findOne({ userId }), mongoSession)
      : null;
  if (profileForStats) {
    await reconcileWorkoutStatsForProfile(userId, profileForStats, mongoSession);
  }
}

async function deleteWorkout(workoutId, userId) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await deleteWorkoutInTransaction(workoutId, userId, session);
    });
    enqueueWorkoutPostProcess({
      eventType: 'WORKOUT_DELETED',
      userId: String(userId),
      workoutId: String(workoutId),
    }).catch(() => {});
    return result;
  } finally {
    await session.endSession();
  }
}

async function deleteWorkoutInTransaction(workoutId, userId, session) {
  const workout = await bindSession(WorkoutSessionModel.findOne({ _id: workoutId, userId }), session);
  if (!workout) throw ApiError.notFound('Workout session not found');

  if (workout.status !== 'COMPLETED') {
    await WorkoutSessionModel.deleteOne({ _id: workout._id, userId }, { session });
    return {
      success: true,
      message: 'Workout session deleted.',
      deletedWorkoutId: workout._id,
      revertedXp: 0,
      revertedBlood: 0,
    };
  }

  const ledgerFilter = {
    userId,
    $or: [
      { sourceId: workout._id },
      { eventKey: `evt_WORKOUT_COMPLETE_${workout._id}` },
      { 'metadata.workoutId': workout._id.toString() },
    ],
  };

  const ledgerEntries = await bindSession(
    ProgressionLedgerModel.find(ledgerFilter),
    session
  );

  let totalXpToRevert = 0;
  let totalBloodToRevert = 0;
  let totalParagonToRevert = 0;
  for (const entry of ledgerEntries) {
    totalXpToRevert += entry.xpDelta || 0;
    totalBloodToRevert += entry.bloodDelta || 0;
    totalParagonToRevert += entry.paragonDelta || 0;
  }
  if (totalXpToRevert === 0 && (workout.xpAwarded || 0) > 0) {
    totalXpToRevert = workout.xpAwarded;
  }

  const profile = await bindSession(ProfileModel.findOne({ userId }), session);
  if (profile && (totalXpToRevert > 0 || totalBloodToRevert > 0 || totalParagonToRevert > 0)) {
    const newTotalXp = Math.max(0, (profile.totalXp || 0) - totalXpToRevert);
    const isXpMaxed = newTotalXp >= MAX_XP;
    const newBlood = Math.max(0, (profile.blood || 0) - totalBloodToRevert);
    const newParagon = Math.max(0, (profile.paragonXp || 0) - totalParagonToRevert);
    const levelData = calculateLevelFromXp(newTotalXp);
    const rankData = getRankForXp(newTotalXp);
    const bloodData = calculateBloodLevelFromBlood(newBlood);
    const paragonData = calculateParagonFromOverflow(newParagon);

    profile.totalXp = newTotalXp;
    profile.currentLevel = levelData.level;
    profile.reaperRank = rankData.id;
    profile.isXpMaxed = isXpMaxed;
    profile.blood = newBlood;
    profile.bloodLevel = isXpMaxed ? bloodData.bloodLevel : 0;
    profile.bloodRank = isXpMaxed ? bloodData.bloodRankId : 'NONE';
    profile.paragonXp = newParagon;
    profile.paragonLevel = paragonData.paragonLevel;
    await profile.save({ session });
  }

  await ProgressionLedgerModel.deleteMany(ledgerFilter, { session });

  await recomputeAffectedPersonalRecords(userId, workout._id, {
    session,
    excludeWorkoutId: workout._id,
  });
  await SocialPostModel.deleteMany({ userId, workoutSessionId: workout._id }, { session });

  const deletedApprovedSubsQuery = bindSession(
    CompetitionSubmissionModel.find({
      userId,
      workoutSessionId: workout._id,
      status: 'APPROVED',
    }),
    session
  );
  const approvedSubmissions = typeof deletedApprovedSubsQuery?.lean === 'function'
    ? await deletedApprovedSubsQuery.lean()
    : (Array.isArray(deletedApprovedSubsQuery) ? deletedApprovedSubsQuery : []);

  for (const sub of approvedSubmissions) {
    if (!sub?.competitionId) continue;
    const participantQuery = bindSession(
      CompetitionParticipantModel.findOne({ competitionId: sub.competitionId, userId }),
      session
    );
    const participant = await participantQuery;
    if (participant && typeof participant.save === 'function') {
      participant.currentScore = Math.max(0, Math.round(((participant.currentScore || 0) - (sub.scoreCalculated || 0)) * 100) / 100);
      participant.approvedSubmissionsCount = Math.max(0, (participant.approvedSubmissionsCount || 0) - 1);
      await participant.save({ session });
    }
  }

  await CompetitionSubmissionModel.deleteMany({ userId, workoutSessionId: workout._id }, { session });

  const remainingLedgerQ = bindSession(
    ProgressionLedgerModel.find({ userId }),
    session
  );
  const sortedLedgerQ = typeof remainingLedgerQ?.sort === 'function'
    ? remainingLedgerQ.sort({ createdAt: 1 })
    : remainingLedgerQ;
  const resolvedLedger = typeof sortedLedgerQ?.lean === 'function'
    ? await sortedLedgerQ.lean()
    : await sortedLedgerQ;
  const remainingLedger = Array.isArray(resolvedLedger) ? resolvedLedger : [];

  let runningXp = 0;
  let runningBlood = 0;
  let runningParagon = 0;
  const bulkOps = [];
  for (const entry of remainingLedger) {
    runningXp = Math.min(MAX_XP, Math.max(0, runningXp + (entry.xpDelta || 0)));
    runningBlood = Math.min(MAX_BLOOD, Math.max(0, runningBlood + (entry.bloodDelta || 0)));
    runningParagon = Math.max(0, runningParagon + (entry.paragonDelta || 0));
    if (
      entry.balanceSnapshot !== runningXp ||
      (entry.bloodSnapshot || 0) !== runningBlood ||
      (entry.paragonSnapshot || 0) !== runningParagon
    ) {
      bulkOps.push({
        updateOne: {
          filter: { _id: entry._id },
          update: {
            $set: {
              balanceSnapshot: runningXp,
              bloodSnapshot: runningBlood,
              paragonSnapshot: runningParagon,
            },
          },
        },
      });
    }
  }

  if (bulkOps.length > 0) {
    if (typeof ProgressionLedgerModel.bulkWrite === 'function') {
      await ProgressionLedgerModel.bulkWrite(bulkOps, { session });
    } else {
      for (const op of bulkOps) {
        await ProgressionLedgerModel.updateOne(op.updateOne.filter, op.updateOne.update, { session });
      }
    }
  }

  await WorkoutSessionModel.deleteOne({ _id: workout._id, userId }, { session });
  if (profile) {
    await reconcileWorkoutStatsForProfile(userId, profile, session);
  }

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
  getExerciseLastPerformance,
  getProgressiveOverloadAnalytics,
};
