const mongoose = require('mongoose');
const { WorkoutSessionModel } = require('../../models/workoutSession.model');
const { resolveSidesMultiplier } = require('./workoutSession.helper');

async function getExerciseLastPerformance(exerciseId, userId) {
  const matchExercise = String(exerciseId);
  const workout = await WorkoutSessionModel.findOne({
    userId,
    status: 'COMPLETED',
    'sets.exerciseId': {
      $in: [
        matchExercise,
        mongoose.Types.ObjectId.isValid(matchExercise) ? new mongoose.Types.ObjectId(matchExercise) : matchExercise,
      ],
    },
  })
    .sort({ endedAt: -1, completedAt: -1, createdAt: -1 })
    .lean();

  if (!workout) {
    return {
      exerciseId: matchExercise,
      exerciseName: null,
      lastPerformedAt: null,
      workoutTitle: null,
      sets: [],
      estimated1RMKg: 0,
    };
  }

  const exerciseSets = (workout.sets || []).filter(
    (s) => String(s.exerciseId) === matchExercise && s.isCompleted
  );

  let bestEstimated1RM = 0;
  for (const set of exerciseSets) {
    if (set.setType !== 'WARMUP' && (set.weightKg || 0) > 0 && (set.repsCompleted || 0) > 0) {
      const epley = Math.round(set.weightKg * (1 + set.repsCompleted / 30) * 10) / 10;
      if (epley > bestEstimated1RM) {
        bestEstimated1RM = epley;
      }
    }
  }

  return {
    exerciseId: matchExercise,
    exerciseName: exerciseSets[0]?.exerciseName || null,
    lastPerformedAt: workout.endedAt || workout.completedAt || workout.createdAt,
    workoutTitle: workout.title,
    sets: exerciseSets.map((s, idx) => ({
      setId: s.setId || `set-${idx}`,
      setNumber: s.setNumber || idx + 1,
      setType: s.setType || 'WORKING',
      weightKg: s.weightKg || 0,
      repsCompleted: s.repsCompleted || 0,
      rpe: s.rpe || 8,
    })),
    estimated1RMKg: bestEstimated1RM,
  };
}

async function getProgressiveOverloadAnalytics(userId, query = {}) {
  const { exerciseId } = query;

  const filter = {
    userId,
    status: 'COMPLETED',
  };
  if (typeof exerciseId === 'string' && exerciseId.trim() && mongoose.isValidObjectId(exerciseId.trim())) {
    const trimmedId = exerciseId.trim();
    filter['sets.exerciseId'] = {
      $in: [trimmedId, new mongoose.Types.ObjectId(trimmedId)],
    };
  }

  let workoutQuery = WorkoutSessionModel.find(filter).sort({ startedAt: -1 });
  if (typeof workoutQuery?.select === 'function') {
    workoutQuery = workoutQuery.select(
      '_id title startedAt endedAt completedAt createdAt totalVolumeKg sets.exerciseId sets.exerciseName sets.weightKg sets.repsCompleted sets.setNumber sets.setType sets.rpe sets.isCompleted sets.laterality sets.sidesMultiplier'
    );
  }
  if (typeof workoutQuery?.limit === 'function') {
    workoutQuery = workoutQuery.limit(500);
  }
  const rawWorkouts = await workoutQuery.lean();
  const workouts = Array.isArray(rawWorkouts)
    ? [...rawWorkouts].sort((a, b) => new Date(a.startedAt || 0) - new Date(b.startedAt || 0))
    : [];

  const exercisesMap = new Map();
  const weeklyVolumeMap = new Map();

  workouts.forEach((w) => {
    const sessionDate = w.endedAt || w.completedAt || w.startedAt || w.createdAt || new Date();
    const dateStr = sessionDate instanceof Date
      ? sessionDate.toISOString().slice(0, 10)
      : new Date(sessionDate).toISOString().slice(0, 10);

    const d = new Date(sessionDate);
    const startOfYear = new Date(d.getFullYear(), 0, 1);
    const weekNumber = Math.ceil((((d - startOfYear) / 86400000) + startOfYear.getDay() + 1) / 7);
    const weekKey = `${d.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;

    weeklyVolumeMap.set(weekKey, (weeklyVolumeMap.get(weekKey) || 0) + (Number(w.totalVolumeKg) || 0));

    const workoutExerciseMap = new Map();
    (w.sets || []).forEach((set) => {
      const exKey = (set.exerciseId || set.exerciseName || 'exercise').toString();
      if (!workoutExerciseMap.has(exKey)) {
        workoutExerciseMap.set(exKey, {
          exerciseId: set.exerciseId ? set.exerciseId.toString() : null,
          exerciseName: set.exerciseName || 'Exercise',
          sets: [],
        });
      }
      workoutExerciseMap.get(exKey).sets.push(set);
    });

    workoutExerciseMap.forEach((wEx, exKey) => {
      if (!exercisesMap.has(exKey)) {
        exercisesMap.set(exKey, {
          exerciseId: wEx.exerciseId,
          exerciseName: wEx.exerciseName,
          totalSessions: 0,
          bestEstimated1RM: 0,
          maxWeightKg: 0,
          totalVolumeAllTime: 0,
          history: [],
        });
      }

      const exRecord = exercisesMap.get(exKey);
      exRecord.totalSessions += 1;

      let sessionTopWeight = 0;
      let sessionTopReps = 0;
      let sessionEstimated1RM = 0;
      let sessionVolume = 0;
      const validSets = [];

      wEx.sets.forEach((s) => {
        if (s.isCompleted === false || s.setType === 'WARMUP') return;
        const wKg = Math.max(0, Number(s.weightKg) || 0);
        const reps = Math.max(0, Number(s.repsCompleted) || 0);
        const sides = resolveSidesMultiplier(s);
        sessionVolume += wKg * reps * sides;

        const est1RM = reps > 0 ? Math.round(wKg * (1 + reps / 30) * 10) / 10 : wKg;
        if (est1RM > sessionEstimated1RM) {
          sessionEstimated1RM = est1RM;
        }
        if (wKg > sessionTopWeight || (wKg === sessionTopWeight && reps > sessionTopReps)) {
          sessionTopWeight = wKg;
          sessionTopReps = reps;
        }

        validSets.push({
          setNumber: s.setNumber,
          weightKg: wKg,
          repsCompleted: reps,
          setType: s.setType || 'WORKING',
          rpe: s.rpe || 8,
          isCompleted: Boolean(s.isCompleted),
        });
      });

      if (sessionTopWeight > exRecord.maxWeightKg) {
        exRecord.maxWeightKg = sessionTopWeight;
      }
      if (sessionEstimated1RM > exRecord.bestEstimated1RM) {
        exRecord.bestEstimated1RM = sessionEstimated1RM;
      }
      exRecord.totalVolumeAllTime += sessionVolume;

      const prevSession = exRecord.history[exRecord.history.length - 1];
      let overloadStatus = 'FIRST_SESSION';
      let deltaPercent = 0;

      if (prevSession) {
        if (sessionEstimated1RM > prevSession.estimated1RM || sessionTopWeight > prevSession.topWeightKg) {
          overloadStatus = 'OVERLOADED';
          deltaPercent = prevSession.estimated1RM > 0
            ? Math.round(((sessionEstimated1RM - prevSession.estimated1RM) / prevSession.estimated1RM) * 1000) / 10
            : 0;
        } else if (sessionVolume >= prevSession.volumeKg * 0.95) {
          overloadStatus = 'MAINTAINED';
          deltaPercent = 0;
        } else {
          overloadStatus = 'DELOAD';
          deltaPercent = prevSession.estimated1RM > 0
            ? Math.round(((sessionEstimated1RM - prevSession.estimated1RM) / prevSession.estimated1RM) * 1000) / 10
            : 0;
        }
      }

      exRecord.history.push({
        workoutId: w._id,
        workoutTitle: w.title,
        date: dateStr,
        topWeightKg: sessionTopWeight,
        topReps: sessionTopReps,
        estimated1RM: sessionEstimated1RM,
        volumeKg: Math.round(sessionVolume * 10) / 10,
        setsCount: validSets.length,
        sets: validSets,
        overloadStatus,
        deltaPercent,
      });
    });
  });

  const exercisesList = Array.from(exercisesMap.values()).sort((a, b) => b.totalSessions - a.totalSessions);

  let selectedExerciseData = null;
  if (typeof exerciseId === 'string' && exerciseId.trim()) {
    const targetLower = exerciseId.trim().toLowerCase();
    selectedExerciseData = exercisesList.find(
      (e) => e.exerciseId === exerciseId || e.exerciseName.toLowerCase() === targetLower
    );
  }
  if (!selectedExerciseData && exercisesList.length > 0) {
    selectedExerciseData = exercisesList[0];
  }

  let nextSessionTarget = null;
  if (selectedExerciseData && selectedExerciseData.history.length > 0) {
    const latest = selectedExerciseData.history[selectedExerciseData.history.length - 1];
    const topW = latest.topWeightKg;
    const topR = latest.topReps;

    nextSessionTarget = {
      baseWeightKg: topW,
      baseReps: topR,
      loadProgression: {
        targetWeightKg: topW > 0 ? Math.round((topW + 2.5) * 10) / 10 : 2.5,
        targetReps: Math.max(1, topR),
        rationale: '+2.5kg Micro-load progression for compound intensity',
      },
      repProgression: {
        targetWeightKg: topW,
        targetReps: topR + 1,
        rationale: '+1 Rep progression at existing load for volume density',
      },
      volumeProgression: {
        targetWeightKg: Math.round(topW * 0.9 * 10) / 10,
        targetReps: topR + 2,
        targetSetsDelta: '+1 Back-off set',
        rationale: 'Volume overload with back-off drop-set',
      },
    };
  }

  const weeklyTrends = Array.from(weeklyVolumeMap.entries())
    .map(([week, volumeKg]) => ({ week, volumeKg: Math.round(volumeKg) }))
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-8);

  return {
    totalWorkoutsCompleted: workouts.length,
    trackedExercisesCount: exercisesList.length,
    exercises: exercisesList.map((e) => ({
      exerciseId: e.exerciseId,
      exerciseName: e.exerciseName,
      totalSessions: e.totalSessions,
      bestEstimated1RM: e.bestEstimated1RM,
      maxWeightKg: e.maxWeightKg,
      totalVolumeAllTime: Math.round(e.totalVolumeAllTime),
      latestDate: e.history[e.history.length - 1]?.date,
      latest1RM: e.history[e.history.length - 1]?.estimated1RM,
    })),
    selectedExercise: selectedExerciseData,
    nextSessionTarget,
    weeklyTrends,
  };
}

module.exports = {
  getExerciseLastPerformance,
  getProgressiveOverloadAnalytics,
};
