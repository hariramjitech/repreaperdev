const mongoose = require('mongoose');

const AiRoutineSplitTypes = ['FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS'];

const SplitTypes = [
  ...AiRoutineSplitTypes,
  'ARNOLD_SPLIT',
  'BRO_SPLIT',
  'POWERLIFTING',
  'CALISTHENICS',
  'CUSTOM',
];

const RoutineExerciseSchema = new mongoose.Schema(
  {
    exerciseId: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    exerciseName: {
      type: String,
      required: true,
      trim: true,
    },
    orderIndex: {
      type: Number,
      required: true,
      default: 0,
    },
    targetSets: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      default: 3,
    },
    targetRepsMin: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      default: 8,
    },
    targetRepsMax: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      default: 12,
    },
    targetRpe: {
      type: Number,
      min: 1,
      max: 10,
      default: 8,
    },
    restSeconds: {
      type: Number,
      min: 15,
      max: 600,
      default: 90,
    },
    notes: {
      type: String,
      maxlength: 300,
      default: '',
    },
  },
  { _id: true }
);

const RoutineDaySchema = new mongoose.Schema(
  {
    dayNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 7,
    },
    dayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    targetMuscleGroups: {
      type: [String],
      default: [],
    },
    isRestDay: {
      type: Boolean,
      default: false,
    },
    intensityNumber: {
      type: Number,
      min: 0.5,
      max: 5.0,
      default: 1.0,
    },
    exercises: {
      type: [RoutineExerciseSchema],
      default: [],
    },
  },
  { _id: true }
);

const WorkoutRoutineSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function () {
        return !this.isTemplate;
      },
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    splitType: {
      type: String,
      enum: SplitTypes,
      default: 'CUSTOM',
      index: true,
    },
    daysPerWeek: {
      type: Number,
      min: 1,
      max: 7,
      default: 4,
    },
    isTemplate: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    estimatedDurationMinutes: {
      type: Number,
      min: 1,
      max: 600,
      default: null,
    },
    schedule: {
      type: [RoutineDaySchema],
      default: [],
    },
    intensityNumber: {
      type: Number,
      min: 0.5,
      max: 5.0,
      default: 1.0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user routines lookup
WorkoutRoutineSchema.index({ userId: 1, isArchived: 1 });

// Virtual exercises to return flat list of exercises from scheduled days
WorkoutRoutineSchema.virtual('exercises').get(function () {
  if (!this.schedule || !this.schedule.length) return [];
  return this.schedule.flatMap((d) => d.exercises || []);
});

WorkoutRoutineSchema.set('toJSON', { virtuals: true });
WorkoutRoutineSchema.set('toObject', { virtuals: true });

const WorkoutRoutineModel =
  mongoose.models.WorkoutRoutine ||
  mongoose.model('WorkoutRoutine', WorkoutRoutineSchema);

module.exports = {
  WorkoutRoutineModel,
  SplitTypes,
  AiRoutineSplitTypes,
};
