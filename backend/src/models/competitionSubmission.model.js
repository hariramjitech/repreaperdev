const mongoose = require('mongoose');

const SubmissionStatuses = [
  'PENDING_VERIFICATION',
  'APPROVED',
  'REJECTED',
  'DISPUTED',
];

const CompetitionSubmissionSchema = new mongoose.Schema(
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
    workoutSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutSession',
      required: true,
    },
    scoreCalculated: {
      type: Number,
      required: true,
    },
    proofVideoUrl: {
      type: String,
      default: null,
      trim: true,
    },
    proofNotes: {
      type: String,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: SubmissionStatuses,
      default: 'PENDING_VERIFICATION',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewNotes: {
      type: String,
      maxlength: 500,
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to query submissions by competition and status for organizers
CompetitionSubmissionSchema.index({ competitionId: 1, status: 1 });
CompetitionSubmissionSchema.index({ userId: 1, competitionId: 1 });
CompetitionSubmissionSchema.index({ competitionId: 1, workoutSessionId: 1 }, { unique: true });

const CompetitionSubmissionModel =
  mongoose.models.CompetitionSubmission ||
  mongoose.model('CompetitionSubmission', CompetitionSubmissionSchema);

module.exports = {
  CompetitionSubmissionModel,
  SubmissionStatuses,
};
