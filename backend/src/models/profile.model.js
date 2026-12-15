const mongoose = require('mongoose');
const { EquipmentTypes, SkillLevels } = require('./exercise.model');

const PrimaryGoals = ['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH'];
const PreferredUnits = ['METRIC_KG', 'IMPERIAL_LBS'];
const PrivacyVisibilities = ['PUBLIC', 'FRIENDS_ONLY', 'PRIVATE'];
const Genders = ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY', ''];
const ActivityLevels = ['SEDENTARY', 'LIGHT', 'MODERATE', 'VERY_ACTIVE', 'EXTREME', ''];
const ProfileRoles = ['ATHLETE', 'COACH'];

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
    // Biometric & Physical Fitness Details
    height: {
      type: Number,
      default: null,
      min: 40,
      max: 300,
    },
    weight: {
      type: Number,
      default: null,
      min: 20,
      max: 500,
    },
    targetWeight: {
      type: Number,
      default: null,
      min: 20,
      max: 500,
    },
    bodyFatPercentage: {
      type: Number,
      default: null,
      min: 2,
      max: 75,
    },
    gender: {
      type: String,
      enum: Genders,
      default: '',
    },
    age: {
      type: Number,
      min: 10,
      max: 120,
      default: null,
    },
    // Training & Fitness Blueprint
    fitnessGoals: {
      type: [String],
      default: ['STRENGTH'],
    },
    trainingSplit: {
      type: String,
      default: 'PUSH_PULL_LEGS',
    },
    activityLevel: {
      type: String,
      enum: ActivityLevels,
      default: 'MODERATE',
    },
    dietaryPreference: {
      type: String,
      default: 'STANDARD',
    },
    dailyCalorieTarget: {
      type: Number,
      default: null,
      min: 500,
      max: 15000,
    },
    dailyWaterTargetLiters: {
      type: Number,
      default: null,
      min: 0.5,
      max: 20,
    },
    injuriesOrLimitations: {
      type: String,
      maxlength: 500,
      default: '',
    },
    // Gym Affiliation & Coach Details
    gymAffiliation: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    gymLocation: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    isCoach: {
      type: Boolean,
      default: false,
    },
    coachSpecialty: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    coachBio: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    coachingExperienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },
    certifications: {
      type: [String],
      default: [],
    },
    experienceLevel: {
      type: String,
      enum: SkillLevels,
      default: 'BEGINNER',
    },
    primaryGoal: {
      type: String,
      enum: PrimaryGoals,
      default: 'STRENGTH',
    },
    equipmentAccess: {
      type: [String],
      enum: EquipmentTypes,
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
      enum: PreferredUnits,
      default: 'METRIC_KG',
    },
    privacyVisibility: {
      type: String,
      enum: PrivacyVisibilities,
      default: 'PRIVATE',
    },
    reaperRank: {
      type: String,
      default: 'E_RANK',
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
    currentStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    longestStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastActivityDateKey: {
      type: String,
      default: null,
    },
    streakFreezes: {
      type: Number,
      default: 1,
      min: 0,
      max: 5,
    },
    streakFreezeUsedDates: {
      type: [String],
      default: [],
    },
    streakWeekHistory: {
      type: [String],
      default: [],
    },
    totalWorkouts: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalReps: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalVolumeKg: {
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
    paragonXp: {
      type: Number,
      default: 0,
      min: 0,
    },
    paragonLevel: {
      type: Number,
      default: 0,
      min: 0,
    },
    badges: {
      type: [
        {
          badgeId: { type: String, required: true },
          name: { type: String, required: true },
          category: { type: String, default: 'WARRIOR' },
          tier: { type: String, default: 'BRONZE' },
          unlockedAt: { type: Date, default: Date.now },
          workoutId: { type: mongoose.Schema.Types.ObjectId, default: null },
        },
      ],
      default: [],
    },
    recoveryXpClaimedAt: {
      type: Date,
      default: null,
    },
    isOnboardingCompleted: {
      type: Boolean,
      default: false,
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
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
  PrimaryGoals,
  PreferredUnits,
  PrivacyVisibilities,
  Genders,
  ActivityLevels,
  ProfileRoles,
};
