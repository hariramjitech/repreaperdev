const mongoose = require('mongoose');

const SessionStatuses = ['IN_PROGRESS', 'COMPLETED', 'DISCARDED'];
const SetTypes = ['WARMUP', 'WORKING', 'DROPSET', 'FAILURE'];

const WorkoutSetSchema = new mongoose.Schema(
  {
    setId: {
      type: String,
      required: true,
      trim: true,
    },
    exerciseId: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    exerciseCode: {
      type: String,
      trim: true,
      default: '',
    },
    exerciseName: {
      type: String,
      required: true,
      trim: true,
    },
    setNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    setType: {
      type: String,
      enum: SetTypes,
      default: 'WORKING',
    },
    weightKg: {
      type: Number,
      required: true,
      min: 0,
      max: 500, // Anti-cheat guardrail bound
    },
    repsCompleted: {
      type: Number,
      required: true,
      min: 0,
      max: 100, // Anti-cheat guardrail bound
    },
    rpe: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    rir: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    isCompleted: {
      type: Boolean,
      default: true,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
    laterality: {
      type: String,
      enum: ['BILATERAL', 'UNILATERAL'],
      default: 'BILATERAL',
    },
    sidesMultiplier: {
      type: Number,
      enum: [1, 2],
      default: 1,
    },
  },
  { _id: true }
);

const WorkoutSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    routineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutRoutine',
      default: null,
    },
    routineDayNumber: {
      type: Number,
      min: 1,
      max: 7,
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    status: {
      type: String,
      enum: SessionStatuses,
      default: 'IN_PROGRESS',
      index: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    totalPausedSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRestSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    perceivedRpe: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    totalVolumeKg: {
      type: Number,
      default: 0,
    },
    totalSetsCount: {
      type: Number,
      default: 0,
    },
    totalReps: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalExercises: {
      type: Number,
      default: 0,
      min: 0,
    },
    musclesWorked: {
      type: [String],
      default: [],
    },
    equipmentUsed: {
      type: [String],
      default: [],
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
    sessionMeta: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    xpAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    bloodAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    effortMultiplier: {
      type: Number,
      default: 1.0,
    },
    intensityNumber: {
      type: Number,
      default: 1.0,
      min: 0.5,
      max: 5.0,
    },
    idempotencyKey: {
      type: String,
      trim: true,
    },
    revision: {
      type: Number,
      default: 1,
    },
    completionResult: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    aiVerdict: {
      type: String,
      default: null,
    },
    notes: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    sets: {
      type: [WorkoutSetSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying user workout history chronologically
WorkoutSessionSchema.index({ userId: 1, startedAt: -1 });
WorkoutSessionSchema.index({ userId: 1, status: 1 });
WorkoutSessionSchema.index(
  { userId: 1, idempotencyKey: 1 },
  {
    name: 'uniq_workout_user_idempotency',
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);
WorkoutSessionSchema.index(
  { userId: 1 },
  {
    name: 'uniq_active_workout_per_user',
    unique: true,
    partialFilterExpression: { status: 'IN_PROGRESS' },
  }
);

// Virtual exercises grouping sets by exercise
WorkoutSessionSchema.virtual('exercises').get(function () {
  if (!this.sets || !this.sets.length) return [];
  const exerciseMap = new Map();
  this.sets.forEach((set) => {
    const key = set.exerciseId ? set.exerciseId.toString() : set.exerciseName;
    if (!exerciseMap.has(key)) {
      exerciseMap.set(key, {
        exerciseId: set.exerciseId,
        exerciseName: set.exerciseName,
        sets: [],
      });
    }
    exerciseMap.get(key).sets.push(set);
  });
  return Array.from(exerciseMap.values());
});

WorkoutSessionSchema.set('toJSON', { virtuals: true });
WorkoutSessionSchema.set('toObject', { virtuals: true });

const WorkoutSessionModel =
  mongoose.models.WorkoutSession ||
  mongoose.model('WorkoutSession', WorkoutSessionSchema);

module.exports = {
  WorkoutSessionModel,
  SessionStatuses,
  SetTypes,
};
