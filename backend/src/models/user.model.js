const mongoose = require('mongoose');
const { UserRoles, UserStatuses } = require('../constants/roles.constants');

const UserSchema = new mongoose.Schema(
  {
    clerkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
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
      ref: 'guardianConsents',
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook: auto-compute minor status if dateOfBirth is updated
UserSchema.pre('save', function (next) {
  if (this.isModified('dateOfBirth') && this.dateOfBirth) {
    const ageDiffMs = Date.now() - new Date(this.dateOfBirth).getTime();
    const ageDate = new Date(ageDiffMs);
    const age = Math.abs(ageDate.getUTCFullYear() - 1970);
    this.isMinor = age < 18;
    if (this.isMinor && this.role === UserRoles.ATHLETE) {
      this.role = UserRoles.MINOR_ATHLETE;
    }
  }
  next();
});

const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);

module.exports = {
  UserModel,
  UserRoles,
  UserStatuses,
};
