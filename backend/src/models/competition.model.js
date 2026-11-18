const mongoose = require('mongoose');

const ScoringModes = [
  'VOLUME_LOAD',
  'TOTAL_REPS',
  'SESSION_FREQUENCY',
  'RELATIVE_STRENGTH',
];

const CompetitionStatuses = [
  'UPCOMING',
  'ACTIVE',
  'FINALIZING',
  'COMPLETED',
  'ARCHIVED',
];

const CompetitionSchema = new mongoose.Schema(
  {
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    gymAffiliation: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    scoringMode: {
      type: String,
      enum: ScoringModes,
      required: true,
      index: true,
    },
    targetExerciseIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Exercise',
      },
    ],
    startAt: {
      type: Date,
      required: true,
      index: true,
    },
    endAt: {
      type: Date,
      required: true,
      index: true,
    },
    registrationDeadline: {
      type: Date,
      required: true,
    },
    participantLimit: {
      type: Number,
      default: 500,
      min: 2,
      max: 10000,
    },
    participantsCount: {
      type: Number,
      default: 0,
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    passcode: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: CompetitionStatuses,
      default: 'UPCOMING',
      index: true,
    },
    bannerImageUrl: {
      type: String,
      default: null,
    },
    rules: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for searching active and upcoming competitions
CompetitionSchema.index({ status: 1, startAt: 1, endAt: 1 });
CompetitionSchema.index({ organizerId: 1, status: 1 });

const CompetitionModel =
  mongoose.models.Competition ||
  mongoose.model('Competition', CompetitionSchema);

module.exports = {
  CompetitionModel,
  ScoringModes,
  CompetitionStatuses,
};
