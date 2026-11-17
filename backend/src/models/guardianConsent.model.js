const mongoose = require('mongoose');

const GuardianConsentStatuses = ['PENDING', 'APPROVED', 'REVOKED', 'EXPIRED'];

const GuardianConsentSchema = new mongoose.Schema(
  {
    minorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    guardianEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    consentTokenHash: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: GuardianConsentStatuses,
      default: 'PENDING',
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    ipAddress: {
      type: String,
      default: null,
      required: function () {
        return this.status === 'APPROVED';
      },
    },
    userAgent: {
      type: String,
      default: null,
      required: function () {
        return this.status === 'APPROVED';
      },
    },
  },
  {
    timestamps: true,
  }
);

const GuardianConsentModel =
  mongoose.models.GuardianConsent ||
  mongoose.model('GuardianConsent', GuardianConsentSchema);

module.exports = {
  GuardianConsentModel,
  GuardianConsentStatuses,
};
