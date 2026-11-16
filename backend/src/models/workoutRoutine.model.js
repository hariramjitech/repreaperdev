const mongoose = require('mongoose');

const SplitTypes = ['FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS', 'CUSTOM'];

const RoutineExerciseSchema = new mongoose.Schema(
  {
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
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
      required: true,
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
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    schedule: {
      type: [RoutineDaySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user routines lookup
WorkoutRoutineSchema.index({ userId: 1, isArchived: 1 });

const WorkoutRoutineModel =
  mongoose.models.WorkoutRoutine ||
  mongoose.model('WorkoutRoutine', WorkoutRoutineSchema);

module.exports = {
  WorkoutRoutineModel,
  SplitTypes,
};
