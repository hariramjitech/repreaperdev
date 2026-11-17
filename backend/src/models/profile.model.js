const mongoose = require('mongoose');

const ProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    clerkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: '',
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    bio: {
      type: String,
      maxlength: 500,
      default: '',
    },
    experienceLevel: {
      type: String,
      enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
      default: 'BEGINNER',
    },
    primaryGoal: {
      type: String,
      enum: ['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH'],
      default: 'STRENGTH',
    },
    equipmentAccess: {
      type: [String],
      enum: [
        'BODYWEIGHT',
        'DUMBBELLS',
        'BARBELL',
        'KETTLEBELL',
        'CABLES',
        'MACHINES',
        'RESISTANCE_BANDS',
        'PULL_UP_BAR',
        'FULL_GYM',
      ],
      default: ['BODYWEIGHT', 'BARBELL', 'DUMBBELLS'],
    },
    trainingDaysPerWeek: {
      type: Number,
      min: 1,
      max: 7,
      default: 4,
    },
    preferredUnits: {
      type: String,
      enum: ['METRIC_KG', 'IMPERIAL_LBS'],
      default: 'METRIC_KG',
    },
    privacyVisibility: {
      type: String,
      enum: ['PUBLIC', 'FRIENDS_ONLY', 'PRIVATE'],
      default: 'PRIVATE',
    },
    reaperRank: {
      type: String,
      default: 'TRAINEE',
    },
    currentLevel: {
      type: Number,
      default: 1,
      min: 1,
    },
    totalXp: {
      type: Number,
      default: 0,
      min: 0,
    },
    isXpMaxed: {
      type: Boolean,
      default: false,
    },
    blood: {
      type: Number,
      default: 0,
      min: 0,
    },
    bloodLevel: {
      type: Number,
      default: 0,
      min: 0,
    },
    bloodRank: {
      type: String,
      default: 'NONE',
    },
    recoveryXpClaimedAt: {
      type: Date,
      default: null,
    },
    isOnboardingCompleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

ProfileSchema.pre('validate', function () {
  if (Array.isArray(this.equipmentAccess)) {
    this.equipmentAccess = this.equipmentAccess.map((equipment) =>
      equipment === 'DUMBBELL' ? 'DUMBBELLS' : equipment
    );
  }
});

const ProfileModel = mongoose.models.Profile || mongoose.model('Profile', ProfileSchema);

module.exports = {
  ProfileModel,
};
