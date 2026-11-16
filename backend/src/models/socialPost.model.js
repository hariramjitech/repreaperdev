const mongoose = require('mongoose');

const SocialPostSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workoutSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkoutSession',
      default: null,
    },
    caption: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    kudosCount: {
      type: Number,
      default: 0,
    },
    kudosUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    isModerated: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

SocialPostSchema.index({ createdAt: -1 });

const SocialPostModel =
  mongoose.models.SocialPost || mongoose.model('SocialPost', SocialPostSchema);

module.exports = {
  SocialPostModel,
};
