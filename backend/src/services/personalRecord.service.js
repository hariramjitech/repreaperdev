const { PersonalRecordModel } = require('../models/personalRecord.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { resolveSidesMultiplier } = require('./workout/workoutSession.helper');

function bindSession(query, session) {
  return session && query && typeof query.session === 'function'
    ? query.session(session)
    : query;
}

/**
 * Calculates estimated 1RM using the validated Epley formula.
 * Epley Formula: 1RM = weight * (1 + reps / 30)
 */
function calculateEstimated1RM(weightKg, reps) {
  if (reps === 1) return weightKg;
  if (reps <= 0 || weightKg <= 0) return 0;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Evaluates completed sets from a workout session, detects new PRs,
 * updates the PR registry, and returns the list of newly achieved PRs.
 */
async function evaluateSessionPersonalRecords(userId, workoutSessionId, sets, session) {
  const newPrsAchieved = [];

  // Group completed working sets by exercise
  const byExercise = {};
  for (const set of sets) {
    if (!set.isCompleted || set.setType === 'WARMUP' || !set.exerciseId) continue;
    const exId = set.exerciseId.toString();
    if (!byExercise[exId]) {
      byExercise[exId] = {
        exerciseId: set.exerciseId,
        exerciseName: set.exerciseName,
        maxWeight: 0,
        maxWeightReps: 0,
        maxEstimated1RM: 0,
        totalVolume: 0,
      };
    }

    const weight = Math.max(0, Number(set.weightKg) || 0);
    const reps = Math.max(0, Number(set.repsCompleted ?? set.reps) || 0);
    const sides = resolveSidesMultiplier(set);
    const e1rm = calculateEstimated1RM(weight, reps);

    if (reps > 0 && weight > byExercise[exId].maxWeight) {
      byExercise[exId].maxWeight = weight;
      byExercise[exId].maxWeightReps = reps;
    }

    if (e1rm > byExercise[exId].maxEstimated1RM) {
      byExercise[exId].maxEstimated1RM = e1rm;
    }

    byExercise[exId].totalVolume += weight * reps * sides;
  }

  // Compare against historical records in database
  for (const exId of Object.keys(byExercise)) {
    const data = byExercise[exId];

    // Check 1: MAX_WEIGHT PR
    if (data.maxWeight > 0) {
      const existingMaxWeight = await bindSession(PersonalRecordModel.findOne({
        userId,
        exerciseId: data.exerciseId,
        recordType: 'MAX_WEIGHT',
      }), session);

      if (!existingMaxWeight || data.maxWeight > existingMaxWeight.value) {
        await PersonalRecordModel.findOneAndUpdate(
          { userId, exerciseId: data.exerciseId, recordType: 'MAX_WEIGHT' },
          {
            exerciseName: data.exerciseName,
            value: data.maxWeight,
            reps: data.maxWeightReps,
            achievedInSessionId: workoutSessionId,
            achievedAt: new Date(),
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, session }
        );

        newPrsAchieved.push({
          type: 'MAX_WEIGHT',
          exerciseName: data.exerciseName,
          value: data.maxWeight,
          reps: data.maxWeightReps,
          previousValue: existingMaxWeight ? existingMaxWeight.value : null,
        });
      }
    }

    // Check 2: ESTIMATED_1RM PR
    if (data.maxEstimated1RM > 0) {
      const existing1RM = await bindSession(PersonalRecordModel.findOne({
        userId,
        exerciseId: data.exerciseId,
        recordType: 'ESTIMATED_1RM',
      }), session);

      if (!existing1RM || data.maxEstimated1RM > existing1RM.value) {
        await PersonalRecordModel.findOneAndUpdate(
          { userId, exerciseId: data.exerciseId, recordType: 'ESTIMATED_1RM' },
          {
            exerciseName: data.exerciseName,
            value: data.maxEstimated1RM,
            achievedInSessionId: workoutSessionId,
            achievedAt: new Date(),
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, session }
        );

        newPrsAchieved.push({
          type: 'ESTIMATED_1RM',
          exerciseName: data.exerciseName,
          value: data.maxEstimated1RM,
          previousValue: existing1RM ? existing1RM.value : null,
        });
      }
    }

    if (data.totalVolume > 0) {
      const existingMaxVolume = await bindSession(PersonalRecordModel.findOne({
        userId,
        exerciseId: data.exerciseId,
        recordType: 'MAX_VOLUME',
      }), session);

      if (!existingMaxVolume || data.totalVolume > existingMaxVolume.value) {
        await PersonalRecordModel.findOneAndUpdate(
          { userId, exerciseId: data.exerciseId, recordType: 'MAX_VOLUME' },
          {
            exerciseName: data.exerciseName,
            value: data.totalVolume,
            achievedInSessionId: workoutSessionId,
            achievedAt: new Date(),
          },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, session }
        );

        newPrsAchieved.push({
          type: 'MAX_VOLUME',
          exerciseName: data.exerciseName,
          value: data.totalVolume,
          previousValue: existingMaxVolume ? existingMaxVolume.value : null,
        });
      }
    }
  }

  return newPrsAchieved;
}

/**
 * Retrieves all personal records for an athlete.
 */
async function getUserPersonalRecords(userId) {
  const records = await PersonalRecordModel.find({ userId })
    .sort({ achievedAt: -1 })
    .lean();

  return records;
}

/**
 * Recomputes personal records affected by editing or deleting a workout session.
 * Evaluates affected exercises against all relevant completed sessions for an athlete:
 * - Upgrades the PR if the session achieved a new best
 * - Downgrades the PR to another completed session if the session's sets were lowered or removed
 * - Deletes the PR if no completed session contains qualifying sets for that exercise
 *
 * @param {string|ObjectId} userId - Athlete ID
 * @param {Object|string|ObjectId} workoutOrId - Workout session document or ID being updated/deleted
 * @param {Object} [options]
 * @param {ClientSession} [options.session] - MongoDB transaction session
 * @param {Object} [options.currentWorkout] - In-memory workout object with updated sets
 * @param {string|ObjectId} [options.excludeWorkoutId] - Workout ID to exclude (e.g. during workout deletion)
 * @param {Array<string|ObjectId>} [options.exerciseIds] - Explicit exercise IDs to recompute
 * @param {Array<Object>} [options.completedSessions] - Optional pre-loaded completed sessions
 * @returns {Promise<Array>} List of PRs currently held by the workout session
 */
async function recomputeAffectedPersonalRecords(userId, workoutOrId, options = {}) {
  const session = options.session;
  const isDoc = typeof workoutOrId === 'object' && workoutOrId !== null;
  const workoutId = isDoc ? workoutOrId._id : workoutOrId;
  const currentWorkout = options.currentWorkout || (isDoc ? workoutOrId : null);

  // 1. Identify PRs currently attributed to this workout session
  const prsAttributedQuery = bindSession(
    PersonalRecordModel.find({
      userId,
      achievedInSessionId: workoutId,
    }),
    session
  );
  let prsAttributedToSession = await prsAttributedQuery;
  if (prsAttributedToSession && typeof prsAttributedToSession.lean === 'function') {
    prsAttributedToSession = await prsAttributedToSession.lean();
  } else if (Array.isArray(prsAttributedToSession)) {
    prsAttributedToSession = prsAttributedToSession.map((p) => (p && typeof p.toObject === 'function' ? p.toObject() : p));
  } else {
    prsAttributedToSession = [];
  }

  // 2. Build map of all affected exercises
  const affectedExerciseMap = new Map();

  for (const pr of prsAttributedToSession) {
    if (pr && pr.exerciseId) {
      affectedExerciseMap.set(pr.exerciseId.toString(), {
        exerciseId: pr.exerciseId,
        exerciseName: pr.exerciseName || '',
      });
    }
  }

  if (currentWorkout && Array.isArray(currentWorkout.sets)) {
    for (const set of currentWorkout.sets) {
      if (set && set.exerciseId) {
        const key = set.exerciseId.toString();
        if (!affectedExerciseMap.has(key)) {
          affectedExerciseMap.set(key, {
            exerciseId: set.exerciseId,
            exerciseName: set.exerciseName || '',
          });
        }
      }
    }
  }

  if (Array.isArray(options.exerciseIds)) {
    for (const id of options.exerciseIds) {
      if (id) {
        const key = id.toString();
        if (!affectedExerciseMap.has(key)) {
          affectedExerciseMap.set(key, {
            exerciseId: id,
            exerciseName: '',
          });
        }
      }
    }
  }

  if (affectedExerciseMap.size === 0) {
    return [];
  }

  // 3. Fetch completed workout sessions for this athlete
  let completedSessions;
  if (Array.isArray(options.completedSessions)) {
    completedSessions = options.completedSessions;
  } else {
    const filter = {
      userId,
      status: 'COMPLETED',
    };
    if (options.excludeWorkoutId) {
      filter._id = { $ne: options.excludeWorkoutId };
    }
    let query = WorkoutSessionModel.find(filter);
    if (query && typeof query.lean === 'function') {
      query = query.lean();
    }
    completedSessions = await bindSession(query, session);
    if (completedSessions && typeof completedSessions.lean === 'function') {
      completedSessions = await completedSessions.lean();
    } else if (Array.isArray(completedSessions)) {
      completedSessions = completedSessions.map((s) => (s && typeof s.toObject === 'function' ? s.toObject() : s));
    } else {
      completedSessions = [];
    }
  }

  const sessionMap = new Map();
  for (const s of completedSessions) {
    if (s && s._id) {
      const obj = typeof s.toObject === 'function' ? s.toObject() : s;
      sessionMap.set(s._id.toString(), obj);
    }
  }

  if (
    currentWorkout &&
    currentWorkout._id &&
    currentWorkout.status === 'COMPLETED' &&
    (!options.excludeWorkoutId || options.excludeWorkoutId.toString() !== currentWorkout._id.toString())
  ) {
    const currentObj = typeof currentWorkout.toObject === 'function' ? currentWorkout.toObject() : currentWorkout;
    sessionMap.set(currentObj._id.toString(), currentObj);
  }

  const allSessions = Array.from(sessionMap.values());

  // Sort sessions chronologically (earliest first)
  allSessions.sort((a, b) => {
    const dateA = new Date(a.completedAt || a.endedAt || a.startedAt || a.createdAt || 0).getTime();
    const dateB = new Date(b.completedAt || b.endedAt || b.startedAt || b.createdAt || 0).getTime();
    return dateA - dateB;
  });

  // 4. For each affected exercise, compute the best MAX_WEIGHT, ESTIMATED_1RM, and MAX_VOLUME
  for (const affected of affectedExerciseMap.values()) {
    let bestMaxWeight = 0;
    let bestMaxWeightReps = 1;
    let bestMaxWeightSessionId = null;
    let bestMaxWeightAchievedAt = null;
    let bestMaxWeightExerciseName = affected.exerciseName;

    let best1RM = 0;
    let best1RMReps = 1;
    let best1RMSessionId = null;
    let best1RMAchievedAt = null;
    let best1RMExerciseName = affected.exerciseName;

    let bestVolume = 0;
    let bestVolumeSessionId = null;
    let bestVolumeAchievedAt = null;
    let bestVolumeExerciseName = affected.exerciseName;

    for (const sess of allSessions) {
      let sessionExerciseVolume = 0;
      const sessionDate = sess.completedAt || sess.endedAt || sess.startedAt || sess.createdAt || new Date();

      for (const set of (sess.sets || [])) {
        if (!set || !set.isCompleted || set.setType === 'WARMUP') continue;
        if (!set.exerciseId || set.exerciseId.toString() !== affected.exerciseId.toString()) continue;

        const weight = Math.max(0, Number(set.weightKg) || 0);
        const reps = Math.max(0, Number(set.repsCompleted ?? set.reps) || 0);
        const sides = resolveSidesMultiplier(set);
        const exName = set.exerciseName || bestMaxWeightExerciseName;

        if (reps > 0 && weight > bestMaxWeight) {
          bestMaxWeight = weight;
          bestMaxWeightReps = reps;
          bestMaxWeightSessionId = sess._id;
          bestMaxWeightAchievedAt = sessionDate;
          bestMaxWeightExerciseName = exName;
        }

        const e1rm = calculateEstimated1RM(weight, reps);
        if (e1rm > best1RM) {
          best1RM = e1rm;
          best1RMReps = reps;
          best1RMSessionId = sess._id;
          best1RMAchievedAt = sessionDate;
          best1RMExerciseName = exName;
        }

        sessionExerciseVolume += weight * reps * sides;
      }

      if (sessionExerciseVolume > bestVolume) {
        bestVolume = sessionExerciseVolume;
        bestVolumeSessionId = sess._id;
        bestVolumeAchievedAt = sessionDate;
        bestVolumeExerciseName = bestMaxWeightExerciseName;
      }
    }

    // Apply or clean up MAX_WEIGHT
    if (bestMaxWeight > 0 && bestMaxWeightSessionId) {
      await PersonalRecordModel.findOneAndUpdate(
        { userId, exerciseId: affected.exerciseId, recordType: 'MAX_WEIGHT' },
        {
          exerciseName: bestMaxWeightExerciseName,
          value: bestMaxWeight,
          reps: bestMaxWeightReps,
          achievedInSessionId: bestMaxWeightSessionId,
          achievedAt: bestMaxWeightAchievedAt,
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, session }
      );
    } else {
      if (typeof PersonalRecordModel.findOneAndDelete === 'function') {
        await bindSession(
          PersonalRecordModel.findOneAndDelete({
            userId,
            exerciseId: affected.exerciseId,
            recordType: 'MAX_WEIGHT',
          }),
          session
        );
      } else if (typeof PersonalRecordModel.deleteOne === 'function') {
        await PersonalRecordModel.deleteOne(
          { userId, exerciseId: affected.exerciseId, recordType: 'MAX_WEIGHT' },
          { session }
        );
      }
    }

    // Apply or clean up ESTIMATED_1RM
    if (best1RM > 0 && best1RMSessionId) {
      await PersonalRecordModel.findOneAndUpdate(
        { userId, exerciseId: affected.exerciseId, recordType: 'ESTIMATED_1RM' },
        {
          exerciseName: best1RMExerciseName,
          value: best1RM,
          reps: best1RMReps || 1,
          achievedInSessionId: best1RMSessionId,
          achievedAt: best1RMAchievedAt,
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, session }
      );
    } else {
      if (typeof PersonalRecordModel.findOneAndDelete === 'function') {
        await bindSession(
          PersonalRecordModel.findOneAndDelete({
            userId,
            exerciseId: affected.exerciseId,
            recordType: 'ESTIMATED_1RM',
          }),
          session
        );
      } else if (typeof PersonalRecordModel.deleteOne === 'function') {
        await PersonalRecordModel.deleteOne(
          { userId, exerciseId: affected.exerciseId, recordType: 'ESTIMATED_1RM' },
          { session }
        );
      }
    }

    // Apply or clean up MAX_VOLUME
    if (bestVolume > 0 && bestVolumeSessionId) {
      await PersonalRecordModel.findOneAndUpdate(
        { userId, exerciseId: affected.exerciseId, recordType: 'MAX_VOLUME' },
        {
          exerciseName: bestVolumeExerciseName,
          value: bestVolume,
          reps: 1,
          achievedInSessionId: bestVolumeSessionId,
          achievedAt: bestVolumeAchievedAt,
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, session }
      );
    } else {
      if (typeof PersonalRecordModel.findOneAndDelete === 'function') {
        await bindSession(
          PersonalRecordModel.findOneAndDelete({
            userId,
            exerciseId: affected.exerciseId,
            recordType: 'MAX_VOLUME',
          }),
          session
        );
      } else if (typeof PersonalRecordModel.deleteOne === 'function') {
        await PersonalRecordModel.deleteOne(
          { userId, exerciseId: affected.exerciseId, recordType: 'MAX_VOLUME' },
          { session }
        );
      }
    }
  }

  // 5. Return all PRs currently held by this workout session
  if (!workoutId) {
    return [];
  }

  let remainingQuery = PersonalRecordModel.find({
    userId,
    achievedInSessionId: workoutId,
  });
  if (remainingQuery && typeof remainingQuery.lean === 'function') {
    remainingQuery = remainingQuery.lean();
  }
  let remainingPrs = await bindSession(remainingQuery, session);
  if (remainingPrs && typeof remainingPrs.lean === 'function') {
    remainingPrs = await remainingPrs.lean();
  } else if (Array.isArray(remainingPrs)) {
    remainingPrs = remainingPrs.map((p) => (p && typeof p.toObject === 'function' ? p.toObject() : p));
  } else {
    remainingPrs = [];
  }

  return remainingPrs.map((pr) => ({
    type: pr.recordType,
    recordType: pr.recordType,
    exerciseId: pr.exerciseId,
    exerciseName: pr.exerciseName,
    value: pr.value,
    reps: pr.reps,
    achievedAt: pr.achievedAt,
    achievedInSessionId: pr.achievedInSessionId,
  }));
}

module.exports = {
  calculateEstimated1RM,
  evaluateSessionPersonalRecords,
  recomputeAffectedPersonalRecords,
  getUserPersonalRecords,
};
