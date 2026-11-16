const mongoose = require('mongoose');

const QuestArchetypes = [
  'MOVEMENT_FOCUS',
  'INTENSITY_EXECUTION',
  'VOLUME_TARGET',
  'SANCTUARY_REST',
  'CONSISTENCY',
];

const TargetMetrics = [
  'SETS_COUNT',
  'VOLUME_KG',
  'RIR_THRESHOLD',
  'REST_CLAIM',
  'SESSION_COMPLETED',
];

const UserQuestProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateKey: {
      type: String, // YYYY-MM-DD (UTC)
      required: true,
      index: true,
    },
    questId: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    archetype: {
      type: String,
      enum: QuestArchetypes,
      required: true,
    },
    targetMetric: {
      type: String,
      enum: TargetMetrics,
      required: true,
    },
    targetValue: {
      type: Number,
      required: true,
    },
    currentValue: {
      type: Number,
      default: 0,
    },
    xpReward: {
      type: Number,
      required: true,
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    isClaimed: {
      type: Boolean,
      default: false,
    },
    claimedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to guarantee one instance of each quest per user per day
UserQuestProgressSchema.index(
  { userId: 1, dateKey: 1, questId: 1 },
  { unique: true }
);

const UserQuestProgressModel =
  mongoose.models.UserQuestProgress ||
  mongoose.model('UserQuestProgress', UserQuestProgressSchema);

module.exports = {
  UserQuestProgressModel,
  QuestArchetypes,
  TargetMetrics,
};
