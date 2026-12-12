const mongoose = require('mongoose');

const AuditActions = [
  'USER_ROLE_UPDATED',
  'USER_STATUS_UPDATED',
  'XP_MANUAL_ADJUSTMENT',
  'REPORT_ACTION_TAKEN',
  'REPORT_DISMISSED',
  'DPDP_DATA_EXPORTED',
  'DPDP_DATA_ANONYMIZED',
  'COMPETITION_MODERATED',
  'MEMBER_INVITATION_SENT',
  'USER_DELETED',
  'EXERCISE_REQUEST_APPROVED',
  'EXERCISE_REQUEST_REJECTED',
];

const AuditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: AuditActions,
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      required: true,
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
      maxlength: 300,
    },
    beforeState: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    afterState: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    ipAddress: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable append-only audit trail
  }
);

AuditLogSchema.index({ createdAt: -1 });

const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);

module.exports = {
  AuditLogModel,
  AuditActions,
};
