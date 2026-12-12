const mongoose = require('mongoose');
const {
  MovementPatterns,
  EquipmentTypes,
  SkillLevels,
  LateralityTypes,
  ExerciseTypes,
  MechanicsTypes,
  ForceTypes,
} = require('./exercise.model');

const ExerciseRequestStatuses = ['PENDING', 'APPROVED', 'REJECTED'];

const ExerciseRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    howItIsDone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    targetMuscle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    machineImageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    aiAnalysis: {
      canonicalName: { type: String, trim: true },
      aliases: { type: [String], default: [] },
      movementPattern: { type: String, enum: MovementPatterns, default: 'ISOLATION' },
      primaryMuscle: { type: String, trim: true },
      secondaryMuscles: { type: [String], default: [] },
      equipmentRequired: { type: String, enum: EquipmentTypes, default: 'MACHINES' },
      skillLevel: { type: String, enum: SkillLevels, default: 'BEGINNER' },
      laterality: { type: String, enum: LateralityTypes, default: 'BILATERAL' },
      exerciseType: { type: String, enum: ExerciseTypes, default: 'STRENGTH' },
      mechanics: { type: String, enum: MechanicsTypes, default: 'ISOLATION' },
      force: { type: String, enum: ForceTypes, default: 'OTHER' },
      isRealExercise: { type: Boolean, default: true },
      authenticityReason: { type: String, default: '' },
      instructions: { type: [String], default: [] },
      coachingCues: { type: [String], default: [] },
      contraindications: { type: [String], default: [] },
      machineIdentified: { type: String, default: '' },
      analysisSummary: { type: String, default: '' },
      confidence: { type: String, enum: ['HIGH', 'MEDIUM', 'LOW'], default: 'MEDIUM' },
    },
    status: {
      type: String,
      enum: ExerciseRequestStatuses,
      default: 'PENDING',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    adminNotes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    createdExerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ExerciseRequestSchema.index({ status: 1, createdAt: -1 });

const ExerciseRequestModel =
  mongoose.models.ExerciseRequest ||
  mongoose.model('ExerciseRequest', ExerciseRequestSchema);

module.exports = {
  ExerciseRequestModel,
  ExerciseRequestStatuses,
};
