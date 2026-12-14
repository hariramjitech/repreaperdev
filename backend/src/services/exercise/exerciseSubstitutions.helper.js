const { ExerciseModel } = require('../../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../../models/exerciseSubstitution.model');
const ApiError = require('../../utils/ApiError');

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
  addSubstitution,
  formatSubstitutionsForExercise,
};
