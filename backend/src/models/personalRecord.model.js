const mongoose = require('mongoose');

const RecordTypes = ['MAX_WEIGHT', 'MAX_VOLUME', 'ESTIMATED_1RM'];

const PersonalRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      required: true,
      index: true,
    },
    exerciseName: {
      type: String,
      required: true,
      trim: true,
    },
    recordType: {
      type: String,
      enum: RecordTypes,
      required: true,
      index: true,
    },
    value: {
      type: Number,
      required: true,
      min: 0,
    },
    reps: {
      type: Number,
      default: 1,
      min: 1,
    },
    achievedInSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutSession',
      required: true,
    },
    achievedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure fast single-record lookup per user per exercise per recordType
PersonalRecordSchema.index(
  { userId: 1, exerciseId: 1, recordType: 1 },
  { unique: true }
);

const PersonalRecordModel =
  mongoose.models.PersonalRecord ||
  mongoose.model('PersonalRecord', PersonalRecordSchema);

module.exports = {
  PersonalRecordModel,
  RecordTypes,
};
