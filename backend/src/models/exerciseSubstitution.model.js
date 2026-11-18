const mongoose = require('mongoose');

const EquivalenceTypes = [
  'DIRECT_EQUIVALENT',
  'REGRESSION',
  'PROGRESSION',
  'HOME_ALTERNATIVE',
];

const ExerciseSubstitutionSchema = new mongoose.Schema(
  {
    sourceExerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      required: true,
      index: true,
    },
    targetExerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      required: true,
      index: true,
    },
    equivalenceType: {
      type: String,
      enum: EquivalenceTypes,
      required: true,
      index: true,
    },
    rationale: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    adjustmentNotes: {
      type: String,
      default: '',
      maxlength: 300,
    },
    equipmentLimitation: {
      type: String,
      default: '',
    },
    suitabilityNotes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to guarantee uniqueness of substitution pairs
ExerciseSubstitutionSchema.index(
  { sourceExerciseId: 1, targetExerciseId: 1 },
  { unique: true }
);

const ExerciseSubstitutionModel =
  mongoose.models.ExerciseSubstitution ||
  mongoose.model('ExerciseSubstitution', ExerciseSubstitutionSchema);

module.exports = {
  ExerciseSubstitutionModel,
  EquivalenceTypes,
};
