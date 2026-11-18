const { PersonalRecordModel } = require('../models/personalRecord.model');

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
    if (!set.isCompleted || set.setType === 'WARMUP') continue;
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

    const weight = set.weightKg || 0;
    const reps = set.repsCompleted || 0;
    const e1rm = calculateEstimated1RM(weight, reps);

    if (weight > byExercise[exId].maxWeight) {
      byExercise[exId].maxWeight = weight;
      byExercise[exId].maxWeightReps = reps;
    }

    if (e1rm > byExercise[exId].maxEstimated1RM) {
      byExercise[exId].maxEstimated1RM = e1rm;
    }

    byExercise[exId].totalVolume += weight * reps;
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
        const pr = await PersonalRecordModel.findOneAndUpdate(
          { userId, exerciseId: data.exerciseId, recordType: 'MAX_WEIGHT' },
          {
            exerciseName: data.exerciseName,
            value: data.maxWeight,
            reps: data.maxWeightReps,
            achievedInSessionId: workoutSessionId,
            achievedAt: new Date(),
          },
          { upsert: true, new: true, setDefaultsOnInsert: true, session }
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
          { upsert: true, new: true, setDefaultsOnInsert: true, session }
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
          { upsert: true, new: true, setDefaultsOnInsert: true, session }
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

module.exports = {
  calculateEstimated1RM,
  evaluateSessionPersonalRecords,
  getUserPersonalRecords,
};
