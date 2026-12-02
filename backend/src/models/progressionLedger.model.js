const mongoose = require('mongoose');

const ProgressionSourceTypes = [
  'WORKOUT_COMPLETE',
  'QUEST_COMPLETE',
  'PR_ACHIEVED',
  'REST_DAY_ADHERENCE',
  'COMPETITION_AWARD',
  'ADMIN_ADJUST',
  'BLOOD_GAIN',
  'PARAGON_GAIN',
  'WORKOUT_EDIT_CORRECTION',
];

const ProgressionLedgerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    sourceType: {
      type: String,
      enum: ProgressionSourceTypes,
      required: true,
      index: true,
    },
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    xpDelta: {
      type: Number,
      required: true,
      default: 0,
    },
    balanceSnapshot: {
      type: Number,
      required: true,
    },
    bloodDelta: {
      type: Number,
      default: 0,
    },
    bloodSnapshot: {
      type: Number,
      default: 0,
    },
    paragonDelta: {
      type: Number,
      default: 0,
    },
    paragonSnapshot: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable append-only ledger
  }
);

// Compound indexes for user XP statement and anti-farming check
ProgressionLedgerSchema.index({ userId: 1, createdAt: -1 });
ProgressionLedgerSchema.index({ userId: 1, sourceType: 1, createdAt: -1 });

const ProgressionLedgerModel =
  mongoose.models.ProgressionLedger ||
  mongoose.model('ProgressionLedger', ProgressionLedgerSchema);

module.exports = {
  ProgressionLedgerModel,
  ProgressionSourceTypes,
};
