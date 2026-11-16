const { clerkMiddleware, createClerkClient } = require('@clerk/express');
const { UserModel, UserRoles } = require('../models/user.model');
const { ProfileModel } = require('../models/profile.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const config = require('../config/env');

const clerkClient = createClerkClient({
  secretKey: config.CLERK_SECRET_KEY,
  publishableKey: config.CLERK_PUBLISHABLE_KEY,
});

/**
 * Ensures request has valid Clerk credentials, returning 401 JSON if not.
 */
const requireApiAuth = (req, res, next) => {
  if (!req.auth || !req.auth.userId) {
    return next(ApiError.unauthorized('Authentication required. Please sign in.', 'UNAUTHORIZED'));
  }
  next();
};

/**
 * Ensures user is authenticated via Clerk and synchronized in MongoDB.
 * Auto-provisions User and Profile documents in MongoDB if first visit.
 * Safely guards against concurrent registration race conditions (E11000).
 */
const authenticateAndSyncUser = asyncHandler(async (req, res, next) => {
  const auth = req.auth;

  if (!auth || !auth.userId) {
    throw ApiError.unauthorized('Authentication token missing or invalid');
  }

  const clerkId = auth.userId;

  // Find user in MongoDB
  let user = await UserModel.findOne({ clerkId });
  let profile = null;

  if (!user) {
    // Fetch full user details from Clerk to initialize MongoDB record
    try {
      const clerkUser = await clerkClient.users.getUser(clerkId);
      const primaryEmail = clerkUser.emailAddresses?.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress || '';

      const firstName = clerkUser.firstName || '';
      const lastName = clerkUser.lastName || '';
      const imageUrl = clerkUser.imageUrl || null;

      try {
        user = await UserModel.create({
          clerkId,
          email: primaryEmail || undefined,
          firstName,
          lastName,
          imageUrl,
          role: UserRoles.ATHLETE,
          lastLoginAt: new Date(),
        });
      } catch (userCreateErr) {
        if (userCreateErr.code === 11000) {
          user = await UserModel.findOne({ clerkId });
        } else {
          throw userCreateErr;
        }
      }

      const initialDisplayName =
        (firstName ? `${firstName} ${lastName}`.trim() : '') ||
        (primaryEmail ? primaryEmail.split('@')[0] : '') ||
        `Reaper_${clerkId.slice(-6)}`;

      try {
        profile = await ProfileModel.create({
          userId: user._id,
          clerkId,
          displayName: initialDisplayName,
          avatarUrl: imageUrl,
          reaperRank: 'TRAINEE',
          currentLevel: 1,
          totalXp: 0,
        });
      } catch (profileCreateErr) {
        if (profileCreateErr.code === 11000) {
          profile = await ProfileModel.findOne({ clerkId });
        } else {
          throw profileCreateErr;
        }
      }
    } catch (clerkErr) {
      console.error('Failed to sync user from Clerk to MongoDB:', clerkErr.message);
      throw ApiError.internal('Failed to synchronize user account');
    }
  } else {
    // Update lastLoginAt asynchronously
    UserModel.updateOne({ _id: user._id }, { lastLoginAt: new Date() }).exec();
    profile = await ProfileModel.findOne({ userId: user._id });
    
    // Ensure profile exists if somehow missing
    if (!profile) {
      profile = await ProfileModel.create({
        userId: user._id,
        clerkId,
        displayName: `${user.firstName} ${user.lastName}`.trim() || `Reaper_${clerkId.slice(-6)}`,
        avatarUrl: user.imageUrl,
        reaperRank: 'TRAINEE',
        currentLevel: 1,
      });
    }
  }

  // Attach enriched objects to request
  req.user = user;
  req.profile = profile;
  next();
});

/**
 * Role-Based Access Control (RBAC) middleware
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw ApiError.forbidden(
        `Access denied. Required role: [${allowedRoles.join(', ')}]. Current role: [${req.user.role}].`
      );
    }

    next();
  };
};

module.exports = {
  clerkMiddleware,
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole,
  clerkClient,
};
