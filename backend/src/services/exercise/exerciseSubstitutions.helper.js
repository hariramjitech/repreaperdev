const mongoose = require('mongoose');
const { ExerciseModel } = require('../../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../../models/exerciseSubstitution.model');
const ApiError = require('../../utils/ApiError');
const { normalizeMuscleGroup } = require('./exerciseSearch.helper');

let substitutionsSeeded = false;

async function ensureExerciseSubstitutionsSeeded() {
  if (mongoose.connection.readyState !== 1 || substitutionsSeeded) return;

  const exercises = await ExerciseModel.find({ isPublished: { $ne: false } })
    .select('canonicalName movementPattern primaryMuscle secondaryMuscles equipmentRequired')
    .lean();
  const exerciseIds = exercises.map((exercise) => exercise._id);
  const existingSources = new Set(
    (await ExerciseSubstitutionModel.distinct('sourceExerciseId', {
      sourceExerciseId: { $in: exerciseIds },
    })).map(String)
  );
  const substitutionOperations = [];

  for (const source of exercises) {
    if (existingSources.has(String(source._id))) continue;

    const sourceMuscles = new Set([
      source.primaryMuscle,
      ...(source.secondaryMuscles || []),
    ].map(normalizeMuscleGroup));
    const target = exercises
      .filter((candidate) =>
        String(candidate._id) !== String(source._id) &&
        candidate.movementPattern === source.movementPattern &&
        candidate.equipmentRequired !== source.equipmentRequired &&
        candidate.primaryMuscle &&
        sourceMuscles.has(normalizeMuscleGroup(candidate.primaryMuscle))
      )
      .sort((left, right) => {
        const leftMatch = normalizeMuscleGroup(left.primaryMuscle) === normalizeMuscleGroup(source.primaryMuscle);
        const rightMatch = normalizeMuscleGroup(right.primaryMuscle) === normalizeMuscleGroup(source.primaryMuscle);
        return Number(rightMatch) - Number(leftMatch) ||
          left.canonicalName.localeCompare(right.canonicalName);
      })[0];

    if (!target) continue;

    substitutionOperations.push({
      updateOne: {
        filter: {
          sourceExerciseId: source._id,
          targetExerciseId: target._id,
        },
        update: {
          $setOnInsert: {
            equivalenceType: 'DIRECT_EQUIVALENT',
            rationale: `Shares the ${source.movementPattern.toLowerCase().replaceAll('_', ' ')} pattern and a target muscle group. Adjust load for equipment and stability differences.`,
          },
        },
        upsert: true,
      },
    });
  }

  if (substitutionOperations.length > 0) {
    await ExerciseSubstitutionModel.bulkWrite(substitutionOperations, { ordered: false });
  }
  substitutionsSeeded = true;
}

async function addSubstitution(sourceExerciseId, data) {
  const [source, target] = await Promise.all([
    ExerciseModel.findById(sourceExerciseId),
    ExerciseModel.findById(data.targetExerciseId),
  ]);

  if (!source) throw ApiError.notFound('Source exercise not found');
  if (!target) throw ApiError.notFound('Target exercise not found');

  if (sourceExerciseId.toString() === data.targetExerciseId.toString()) {
    throw ApiError.badRequest('An exercise cannot be a substitution for itself.');
  }

  return ExerciseSubstitutionModel.findOneAndUpdate(
    { sourceExerciseId, targetExerciseId: data.targetExerciseId },
    {
      equivalenceType: data.equivalenceType,
      rationale: data.rationale,
      ...(data.adjustmentNotes !== undefined && { adjustmentNotes: data.adjustmentNotes }),
      ...(data.equipmentLimitation !== undefined && { equipmentLimitation: data.equipmentLimitation }),
      ...(data.suitabilityNotes !== undefined && { suitabilityNotes: data.suitabilityNotes }),
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

function formatSubstitutionsForExercise(id, allSubstitutions) {
  const outgoing = [];
  const incoming = [];

  for (const substitution of allSubstitutions) {
    const isOutgoing =
      String(substitution.sourceExerciseId?._id || substitution.sourceExerciseId) === String(id);
    const base = {
      _id: substitution._id,
      equivalenceType: substitution.equivalenceType,
      rationale: substitution.rationale,
      adjustmentNotes: substitution.adjustmentNotes,
      equipmentLimitation: substitution.equipmentLimitation,
      suitabilityNotes: substitution.suitabilityNotes,
      sourceExercise: substitution.sourceExerciseId,
      targetExercise: substitution.targetExerciseId,
    };

    if (isOutgoing) {
      if (substitution.targetExerciseId) outgoing.push(base);
    } else if (substitution.sourceExerciseId) {
      incoming.push(base);
    }
  }

  const combined = [
    ...outgoing.map((entry) => ({ ...entry, direction: 'OUTGOING' })),
    ...incoming.map((entry) => ({ ...entry, direction: 'INCOMING' })),
  ];
  combined.outgoing = outgoing;
  combined.incoming = incoming;
  return combined;
}

module.exports = {
  ensureExerciseSubstitutionsSeeded,
  addSubstitution,
  formatSubstitutionsForExercise,
};
