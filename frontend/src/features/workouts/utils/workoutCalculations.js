import { getMuscleName, getTargetMuscleNames } from '../../../utils/exerciseFormatters';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export function isValidObjectId(value) {
  return OBJECT_ID_REGEX.test(String(value || ''));
}

/**
 * Resolves the effective sides multiplier (1 or 2) matching backend validateExerciseReferences:
 * only UNILATERAL exercises may multiply by 2 (unless toggled to 1 side).
 */
export function resolveExerciseSidesMultiplier(set = {}, exercise = {}) {
  const laterality = String(set?.laterality || exercise?.laterality || 'BILATERAL').toUpperCase();
  if (laterality !== 'UNILATERAL') return 1;
  if (set?.sidesMultiplier === 1) return 1;
  if (set?.sidesMultiplier === 2) return 2;
  return exercise?.sidesMultiplier === 1 ? 1 : 2;
}

/**
 * Computes completed volume (kg) for a single set.
 * By default excludes WARMUP sets to match backend computeDetailedSessionMetrics.
 */
export function computeSetVolumeKg(set = {}, exercise = {}, { excludeWarmup = true } = {}) {
  if (!set?.isCompleted) return 0;
  const setType = String(set.setType || set.type || 'WORKING').toUpperCase();
  if (excludeWarmup && setType === 'WARMUP') return 0;
  const weight = Number(set.weightKg);
  const reps = Number(set.repsCompleted ?? set.reps);
  if (!Number.isFinite(weight) || weight <= 0 || !Number.isFinite(reps) || reps <= 0) {
    return 0;
  }
  const sides = resolveExerciseSidesMultiplier(set, exercise);
  return weight * reps * sides;
}

/**
 * Computes live workout summary metrics matching backend computeDetailedSessionMetrics:
 * - totalVolumeKg and totalReps sum completed WORKING/DROPSET/FAILURE sets (excluding WARMUP)
 * - warmupSetsCount, warmupReps, warmupVolumeKg track completed warmup sets separately
 */
export function computeWorkoutTotals(exercises = [], { excludeWarmupVolume = true } = {}) {
  let totalVolume = 0;
  let workingVolume = 0;
  let warmupVolume = 0;
  let workingSetsCount = 0;
  let warmupSetsCount = 0;
  let totalReps = 0;
  let warmupReps = 0;
  let unilateralSetsCount = 0;
  const completedExerciseIds = new Set();
  const muscles = new Set();
  const equipment = new Set();

  for (const ex of exercises || []) {
    const exId = String(ex?.exerciseId || ex?.id || ex?._id || ex?.name || '');
    const exEquipment = ex?.equipmentRequired || ex?.equipment;
    const exMuscles = getTargetMuscleNames(ex);
    let hasCompletedSet = false;

    for (const s of ex?.sets || []) {
      if (!s?.isCompleted) continue;
      hasCompletedSet = true;
      const setType = String(s.setType || s.type || 'WORKING').toUpperCase();
      const rawReps = Number(s.repsCompleted ?? s.reps);
      const safeReps = Number.isFinite(rawReps) && rawReps > 0 ? rawReps : 0;
      const sides = resolveExerciseSidesMultiplier(s, ex);
      const weight = Number(s.weightKg);
      const setVol =
        Number.isFinite(weight) && weight > 0 && safeReps > 0
          ? weight * safeReps * sides
          : 0;

      if (sides === 2) unilateralSetsCount += 1;

      if (setType === 'WARMUP') {
        warmupSetsCount += 1;
        warmupReps += safeReps * sides;
        warmupVolume += setVol;
        if (!excludeWarmupVolume) {
          totalVolume += setVol;
          totalReps += safeReps * sides;
        }
      } else {
        workingSetsCount += 1;
        totalReps += safeReps * sides;
        workingVolume += setVol;
        totalVolume += setVol;
      }
    }

    if (hasCompletedSet) {
      if (exId) completedExerciseIds.add(exId);
      if (exEquipment) equipment.add(String(exEquipment).toUpperCase());
      for (const m of exMuscles) {
        if (m) muscles.add(m);
      }
    }
  }

  return {
    totalVolumeKg: Math.round(totalVolume),
    workingVolumeKg: Math.round(workingVolume),
    warmupVolumeKg: Math.round(warmupVolume),
    workingSetsCount,
    completedSetsCount: workingSetsCount,
    warmupSetsCount,
    warmupReps,
    totalSetsCount: workingSetsCount,
    totalReps,
    unilateralSetsCount,
    totalExercises: completedExerciseIds.size,
    musclesWorked: Array.from(muscles),
    equipmentUsed: Array.from(equipment),
  };
}

/**
 * Resolves the canonical reward display (Paragon > Blood > XP) for a completed workout.
 */
export function getWorkoutRewardDisplay(workout = {}, completionOverride = null) {
  const completion = completionOverride || workout?.completionResult || {};
  const progression = completion?.progression || {};
  const paragonAwarded = Number(
    completion?.paragonAwarded ?? progression?.paragonGranted ?? 0
  );
  const bloodAwarded = Number(
    workout?.bloodAwarded ?? completion?.bloodAwarded ?? progression?.bloodGranted ?? 0
  );
  const xpAwarded = Number(
    workout?.xpAwarded ?? completion?.xpAwarded ?? progression?.xpGranted ?? 0
  );
  const isBloodReward =
    paragonAwarded === 0 && (bloodAwarded > 0 || Boolean(completion?.isXpMaxed));

  if (paragonAwarded > 0) {
    return {
      value: paragonAwarded,
      label: 'Paragon Essence',
      shortLabel: 'Paragon',
      isBlood: false,
      isParagon: true,
      xpCapReached: Boolean(completion?.xpCapReached),
    };
  }
  if (isBloodReward) {
    return {
      value: bloodAwarded,
      label: 'Blood',
      shortLabel: 'Blood',
      isBlood: true,
      isParagon: false,
      xpCapReached: Boolean(completion?.xpCapReached),
    };
  }
  return {
    value: xpAwarded,
    label: 'XP',
    shortLabel: 'XP',
    isBlood: false,
    isParagon: false,
    xpCapReached: Boolean(completion?.xpCapReached),
  };
}

/**
 * Converts active or completed workout exercises into valid backend routine exercise entries.
 */
export function buildRoutineExercisesFromWorkout(exercises = []) {
  return (exercises || [])
    .filter((ex) => isValidObjectId(ex?.exerciseId || ex?.id || ex?._id))
    .map((ex, idx) => {
      const allSets = Array.isArray(ex.sets) ? ex.sets : [];
      const workingSets = allSets.filter(
        (s) => String(s?.setType || s?.type || 'WORKING').toUpperCase() !== 'WARMUP'
      );
      const sampleSet = workingSets[0] || allSets[0];
      const rawReps = Number(sampleSet?.repsCompleted ?? sampleSet?.reps);
      const reps = Number.isFinite(rawReps) && rawReps > 0 ? Math.min(100, Math.round(rawReps)) : 8;
      const rawRpe = Number(sampleSet?.rpe);
      const rpe = Number.isFinite(rawRpe) && rawRpe >= 1 ? Math.min(10, rawRpe) : 8;
      const targetSets = Math.max(1, Math.min(12, workingSets.length || allSets.length || 3));

      return {
        exerciseId: String(ex.exerciseId || ex.id || ex._id),
        exerciseName:
          String(ex.exerciseName || ex.canonicalName || ex.name || 'Exercise')
            .trim()
            .slice(0, 100) || 'Exercise',
        orderIndex: idx,
        targetSets,
        targetRepsMin: reps,
        targetRepsMax: Math.min(100, Math.max(reps, reps + 2)),
        targetRpe: rpe,
        restSeconds: 90,
        notes: '',
      };
    });
}

/**
 * Sanitizes a routine schedule array so PUT /routines/:id and POST /routines always pass strict Zod validation.
 */
export function sanitizeRoutineSchedule(schedule = [], fallbackDayName = 'Day 1') {
  const days = Array.isArray(schedule) && schedule.length > 0
    ? schedule
    : [{ dayNumber: 1, dayName: fallbackDayName, targetMuscleGroups: [], isRestDay: false, exercises: [] }];

  return days.slice(0, 7).map((day, dayIdx) => {
    const rawExercises = Array.isArray(day?.exercises) ? day.exercises : [];
    const validExercises = rawExercises.filter((ex) =>
      Boolean(ex?.exerciseId?._id || ex?.exerciseId || ex?.id)
    );

    const targetMuscleGroups = Array.isArray(day?.targetMuscleGroups)
      ? day.targetMuscleGroups.map((m) => getMuscleName(m)).filter(Boolean)
      : [];

    return {
      dayNumber: Math.min(7, Math.max(1, Number(day?.dayNumber) || dayIdx + 1)),
      dayName:
        String(day?.dayName || `Day ${dayIdx + 1}`)
          .trim()
          .slice(0, 60) || `Day ${dayIdx + 1}`,
      targetMuscleGroups,
      isRestDay: Boolean(day?.isRestDay),
      exercises: validExercises.map((ex, exIdx) => {
        const minReps = Math.min(100, Math.max(1, Math.round(Number(ex.targetRepsMin) || 8)));
        const maxReps = Math.min(100, Math.max(minReps, Math.round(Number(ex.targetRepsMax) || 12)));
        const rawRpe = Number(ex.targetRpe);
        const targetRpe = Number.isFinite(rawRpe) && rawRpe >= 1 ? Math.min(10, rawRpe) : 8;
        const rawRest = Number(ex.restSeconds);
        const restSeconds = Number.isFinite(rawRest) && rawRest > 0 ? Math.min(600, Math.max(15, Math.round(rawRest))) : 90;

        return {
          exerciseId: String(ex.exerciseId?._id || ex.exerciseId || ex.id),
          exerciseName:
            String(ex.exerciseName || ex.canonicalName || ex.name || 'Exercise')
              .trim()
              .slice(0, 100) || 'Exercise',
          orderIndex: Number.isInteger(ex.orderIndex) && ex.orderIndex >= 0 ? ex.orderIndex : exIdx,
          targetSets: Math.min(12, Math.max(1, Math.round(Number(ex.targetSets) || 3))),
          targetRepsMin: minReps,
          targetRepsMax: maxReps,
          targetRpe,
          restSeconds,
          notes: typeof ex.notes === 'string' ? ex.notes.slice(0, 300) : '',
        };
      }),
    };
  });
}
