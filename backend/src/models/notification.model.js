const mongoose = require('mongoose');

const NotificationTypes = [
  'RANK_PROMOTION',
  'PR_BROKEN',
  'QUEST_COMPLETED',
  'COMPETITION_APPROVED',
  'COMPETITION_REJECTED',
  'SYSTEM_ANNOUNCEMENT',
];

const NotificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: NotificationTypes,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    link: {
      type: String,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for athlete inbox
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

const NotificationModel =
  mongoose.models.Notification ||
  mongoose.model('Notification', NotificationSchema);

module.exports = {
  NotificationModel,
  NotificationTypes,
};
