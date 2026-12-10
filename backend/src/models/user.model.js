const mongoose = require('mongoose');
const { UserRoles, UserStatuses } = require('../constants/roles.constants');
const { PlanTiers, SubscriptionStatuses } = require('../constants/features.constants');

const UserSchema = new mongoose.Schema(
  {
    clerkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    clerkProvider: {
      type: String,
      enum: ['athlete', 'admin'],
      default: 'athlete',
    },
    clerkIdentities: [
      {
        provider: {
          type: String,
          enum: ['athlete', 'admin'],
          required: true,
        },
        clerkId: {
          type: String,
          required: true,
          trim: true,
        },
      },
    ],
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    firstName: {
      type: String,
      trim: true,
      default: '',
    },
    lastName: {
      type: String,
      trim: true,
      default: '',
    },
    imageUrl: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: Object.values(UserRoles),
      default: UserRoles.ATHLETE,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(UserStatuses),
      default: UserStatuses.ACTIVE,
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    isMinor: {
      type: Boolean,
      default: false,
    },
    guardianConsentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GuardianConsent',
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
    clerkInvitationId: {
      type: String,
      default: null,
    },
    plan: {
      type: String,
      enum: Object.values(PlanTiers),
      default: PlanTiers.FREE,
      index: true,
    },
    subscriptionStatus: {
      type: String,
      enum: Object.values(SubscriptionStatuses),
      default: SubscriptionStatuses.NONE,
    },
    planExpiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

UserSchema.index(
  { 'clerkIdentities.provider': 1, 'clerkIdentities.clerkId': 1 },
  { unique: true, sparse: true }
);

// Pre-save hook: auto-compute minor status if dateOfBirth is updated
UserSchema.pre('save', function () {
  if (this.isModified('dateOfBirth') && this.dateOfBirth) {
    const age = calculateAge(this.dateOfBirth);
    this.isMinor = age < 18;
    if (this.isMinor && this.role === UserRoles.ATHLETE) {
      this.role = UserRoles.MINOR_ATHLETE;
    } else if (!this.isMinor && this.role === UserRoles.MINOR_ATHLETE) {
      this.role = UserRoles.ATHLETE;
    }
  }
});

function calculateAge(dateOfBirth, today = new Date()) {
  const birthDate = new Date(dateOfBirth);
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDifference = today.getUTCMonth() - birthDate.getUTCMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getUTCDate() < birthDate.getUTCDate())
  ) {
    age -= 1;
  }

  return age;
}

const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);

module.exports = {
  UserModel,
  UserRoles,
  UserStatuses,
  calculateAge,
};
