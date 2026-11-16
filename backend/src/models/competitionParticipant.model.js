const mongoose = require('mongoose');

const ParticipantStatuses = ['REGISTERED', 'WITHDRAWN', 'DISQUALIFIED'];

const CompetitionParticipantSchema = new mongoose.Schema(
  {
    competitionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Competition',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ParticipantStatuses,
      default: 'REGISTERED',
      index: true,
    },
    currentScore: {
      type: Number,
      default: 0,
    },
    approvedSubmissionsCount: {
      type: Number,
      default: 0,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring one active entry per athlete per competition
CompetitionParticipantSchema.index(
  { competitionId: 1, userId: 1 },
  { unique: true }
);

// Index for ranking participants
CompetitionParticipantSchema.index({ competitionId: 1, currentScore: -1 });

const CompetitionParticipantModel =
  mongoose.models.CompetitionParticipant ||
  mongoose.model('CompetitionParticipant', CompetitionParticipantSchema);

module.exports = {
  CompetitionParticipantModel,
  ParticipantStatuses,
};
