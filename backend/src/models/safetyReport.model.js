const mongoose = require('mongoose');

const ReportTargetTypes = [
  'USER',
  'POST',
  'COMMENT',
  'COMPETITION_SUBMISSION',
];

const ReportStatuses = ['PENDING', 'REVIEWED', 'ACTION_TAKEN', 'DISMISSED'];

const SafetyReportSchema = new mongoose.Schema(
  {
    reporterUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ReportTargetTypes,
      required: true,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    status: {
      type: String,
      enum: ReportStatuses,
      default: 'PENDING',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actionNotes: {
      type: String,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const UserBlockSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    isMuted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

UserBlockSchema.index({ userId: 1, targetUserId: 1 }, { unique: true });

const SafetyReportModel =
  mongoose.models.SafetyReport || mongoose.model('SafetyReport', SafetyReportSchema);

const UserBlockModel =
  mongoose.models.UserBlock || mongoose.model('UserBlock', UserBlockSchema);

module.exports = {
  SafetyReportModel,
  UserBlockModel,
  ReportTargetTypes,
  ReportStatuses,
};
