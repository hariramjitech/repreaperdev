const mongoose = require('mongoose');

const MovementPatterns = [
  'SQUAT',
  'HINGE',
  'PUSH_HORIZONTAL',
  'PUSH_VERTICAL',
  'PULL_HORIZONTAL',
  'PULL_VERTICAL',
  'CARRY',
  'CORE',
  'ISOLATION',
];

const EquipmentTypes = [
  'BODYWEIGHT',
  'DUMBBELLS',
  'BARBELL',
  'KETTLEBELL',
  'CABLES',
  'MACHINES',
  'RESISTANCE_BANDS',
  'PULL_UP_BAR',
  'FULL_GYM',
];

const SkillLevels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

const ExerciseSchema = new mongoose.Schema(
  {
    canonicalName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    aliases: {
      type: [String],
      default: [],
    },
    movementPattern: {
      type: String,
      enum: MovementPatterns,
      required: true,
      index: true,
    },
    primaryMuscle: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    secondaryMuscles: {
      type: [String],
      default: [],
    },
    equipmentRequired: {
      type: String,
      enum: EquipmentTypes,
      required: true,
      index: true,
    },
    skillLevel: {
      type: String,
      enum: SkillLevels,
      default: 'BEGINNER',
      index: true,
    },
    instructions: {
      type: [String],
      default: [],
    },
    coachingCues: {
      type: [String],
      default: [],
    },
    contraindications: {
      type: [String],
      default: [],
    },
    source: {
      provider: { type: String, default: 'RepReaper curated' },
      recordId: { type: Number, default: null },
      attribution: { type: String, default: null },
      url: { type: String, default: null },
      license: { type: String, default: null },
    },
    videoDemoUrl: {
      type: String,
      default: null,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Virtuals for frontend compatibility
ExerciseSchema.virtual('name').get(function () {
  return this.canonicalName;
});
ExerciseSchema.virtual('equipment').get(function () {
  return this.equipmentRequired;
});
ExerciseSchema.set('toJSON', { virtuals: true });
ExerciseSchema.set('toObject', { virtuals: true });

// Compound text index for text search across name and aliases
ExerciseSchema.index({ canonicalName: 'text', aliases: 'text' });
// Compound index for filtering
ExerciseSchema.index({ movementPattern: 1, equipmentRequired: 1, skillLevel: 1 });

const ExerciseModel = mongoose.models.Exercise || mongoose.model('Exercise', ExerciseSchema);

module.exports = {
  ExerciseModel,
  MovementPatterns,
  EquipmentTypes,
  SkillLevels,
};
