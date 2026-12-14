/**
 * Competition Scoring Engine for RepReaper
 * Implements 4 scientific scoring modes:
 *   - VOLUME_LOAD (Tonnage)
 *   - TOTAL_REPS (Rep volume)
 *   - SESSION_FREQUENCY (Adherence)
 *   - RELATIVE_STRENGTH (DOTS formula based on bodyweight)
 */

const { resolveSidesMultiplier } = require('./workout/workoutSession.helper');

/**
 * Calculates DOTS coefficient for relative strength comparison.
 * Standard formula for male/female powerlifting benchmarking.
 */
function calculateDotsCoefficient(bodyweightKg, isFemale = false) {
  const bw = Math.max(40, Math.min(200, Number(bodyweightKg) || 75));

  if (isFemale) {
    const a = -0.0000010706;
    const b = 0.0005158568;
    const c = -0.1126655495;
    const d = 13.6175032;
    const e = -57.96288;
    const denom = a * Math.pow(bw, 4) + b * Math.pow(bw, 3) + c * Math.pow(bw, 2) + d * bw + e;
    return denom > 0 ? 500 / denom : 1.0;
  } else {
    const a = -0.000001093;
    const b = 0.0007391293;
    const c = -0.1918759221;
    const d = 24.0900756;
    const e = -307.75076;
    const denom = a * Math.pow(bw, 4) + b * Math.pow(bw, 3) + c * Math.pow(bw, 2) + d * bw + e;
    return denom > 0 ? 500 / denom : 1.0;
  }
}

/**
 * Calculates raw competition score for a workout submission according to the competition's scoringMode.
 */
function calculateSubmissionScore({
  scoringMode,
  targetExerciseIds = [],
  workoutSets = [],
  athleteBodyweightKg = 75,
  isFemale = false,
}) {
  const targetIds = targetExerciseIds.map((id) => id.toString());
  const filterByExercise = targetIds.length > 0;

  // Filter valid completed working sets
  const eligibleSets = workoutSets.filter((set) => {
    if (!set || !set.isCompleted || set.setType === 'WARMUP') return false;
    if (filterByExercise && (!set.exerciseId || !targetIds.includes(set.exerciseId.toString()))) {
      return false;
    }
    return true;
  });

  switch (scoringMode) {
    case 'VOLUME_LOAD': {
      let totalTonnage = 0;
      for (const set of eligibleSets) {
        const w = Math.max(0, Number(set.weightKg) || 0);
        const r = Math.max(0, Number(set.repsCompleted ?? set.reps) || 0);
        const sides = resolveSidesMultiplier(set);
        totalTonnage += w * r * sides;
      }
      return Math.round(totalTonnage);
    }

    case 'TOTAL_REPS': {
      let totalReps = 0;
      for (const set of eligibleSets) {
        const r = Math.max(0, Number(set.repsCompleted ?? set.reps) || 0);
        const sides = resolveSidesMultiplier(set);
        totalReps += r * sides;
      }
      return totalReps;
    }

    case 'SESSION_FREQUENCY': {
      // 1 point per verified session with at least 3 eligible sets
      return eligibleSets.length >= 3 ? 1 : 0;
    }

    case 'RELATIVE_STRENGTH': {
      // Find top single lift (or max volume lift) and multiply by DOTS coefficient
      let maxSingleLiftWeight = 0;
      for (const set of eligibleSets) {
        if ((set.repsCompleted || 0) > 0 && (set.weightKg || 0) > maxSingleLiftWeight) {
          maxSingleLiftWeight = set.weightKg;
        }
      }
      const dotsCoeff = calculateDotsCoefficient(athleteBodyweightKg, isFemale);
      const dotsPoints = maxSingleLiftWeight * dotsCoeff;
      return Math.round(dotsPoints * 100) / 100;
    }

    default:
      return 0;
  }
}

module.exports = {
  calculateDotsCoefficient,
  calculateSubmissionScore,
};
