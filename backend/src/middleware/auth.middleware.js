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
 * Extracts authentication state established by Clerk's middleware.
 * Supports Clerk Express middleware-populated request state.
 */
function extractAuth(req) {
  // Clerk Express attaches req.auth as an accessor to verified request state.
  if (typeof req.auth === 'function') {
    try {
      const auth = req.auth();
      if (auth && auth.userId) {
        return auth;
      }
    } catch {}
  }

  // Check if req.auth is already decorated with userId
  if (req.auth && typeof req.auth === 'object' && req.auth.userId) {
    return req.auth;
  }

  return null;
}

function isConfiguredSuperAdmin(clerkId, email) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  return (
    config.ADMIN_CLERK_USER_IDS.includes(clerkId) ||
    (normalizedEmail && config.SUPER_ADMIN_EMAILS.includes(normalizedEmail))
  );
}

async function findOrCreateProfile(profileData) {
  const existingProfile = await ProfileModel.findOne({ userId: profileData.userId });
  if (existingProfile) return existingProfile;

  try {
    return await ProfileModel.create(profileData);
  } catch (error) {
    if (error.code !== 11000) throw error;

    const profileCreatedByConcurrentRequest = await ProfileModel.findOne({
      userId: profileData.userId,
    });
    if (!profileCreatedByConcurrentRequest) throw error;
    return profileCreatedByConcurrentRequest;
  }
}

/**
 * Ensures request has valid Clerk credentials, returning 401 JSON if not.
 */
const requireApiAuth = (req, res, next) => {
  const auth = extractAuth(req);
  if (!auth || !auth.userId) {
    return next(ApiError.unauthorized('Authentication required. Please sign in.', 'UNAUTHORIZED'));
  }
  req.auth = auth;
  req.userId = auth.userId;
  next();
};

/**
 * Ensures user is authenticated via Clerk and synchronized in MongoDB.
 * Auto-provisions User and Profile documents in MongoDB if first visit.
 * Safely guards against concurrent registration race conditions (E11000).
 */
const authenticateAndSyncUser = asyncHandler(async (req, res, next) => {
  const auth = req.auth?.userId ? req.auth : extractAuth(req);

  if (!auth || !auth.userId) {
    throw ApiError.unauthorized('Authentication token missing or invalid');
  }

  req.auth = auth;
  req.userId = auth.userId;
  const clerkId = auth.userId;

  // Find user in MongoDB
  let user = await UserModel.findOne({ clerkId });
  let profile = null;
  let primaryEmail = user?.email || '';
  let verifiedPrimaryEmail = '';

  if (!user) {
    let firstName = '';
    let lastName = '';
    let imageUrl = null;

    // Fetch full user details from Clerk to initialize MongoDB record
    try {
      const clerkUser = await clerkClient.users.getUser(clerkId);
      const primaryEmailAddress = clerkUser.emailAddresses?.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      ) || clerkUser.emailAddresses?.[0];
      verifiedPrimaryEmail =
        primaryEmailAddress?.verification?.status === 'verified'
          ? primaryEmailAddress.emailAddress || ''
          : '';
      primaryEmail = verifiedPrimaryEmail;
      firstName = clerkUser.firstName || '';
      lastName = clerkUser.lastName || '';
      imageUrl = clerkUser.imageUrl || null;
    } catch (clerkErr) {
      console.warn('[Auth Middleware] Clerk getUser note:', clerkErr.message);
      // Fallback to claims in token if available
      if (auth.sessionClaims) {
        firstName = auth.sessionClaims.first_name || '';
        lastName = auth.sessionClaims.last_name || '';
      }
    }

    const isConfiguredAdmin = isConfiguredSuperAdmin(clerkId, verifiedPrimaryEmail);
    try {
      // Check whether this email matches a pending invitation record.
      // If so, upgrade that record instead of creating a new one.
      let linkedByInvitation = false;
      if (primaryEmail) {
        const pendingRecord = await UserModel.findOne({
          email: primaryEmail.trim().toLowerCase(),
          status: 'PENDING_INVITATION',
        });
        if (pendingRecord) {
          pendingRecord.clerkId = clerkId;
          pendingRecord.status = isConfiguredAdmin ? 'ACTIVE' : 'ACTIVE';
          pendingRecord.role = isConfiguredAdmin ? UserRoles.SUPER_ADMIN : pendingRecord.role;
          pendingRecord.firstName = firstName || pendingRecord.firstName;
          pendingRecord.lastName = lastName || pendingRecord.lastName;
          pendingRecord.imageUrl = imageUrl || pendingRecord.imageUrl;
          pendingRecord.lastLoginAt = new Date();
          await pendingRecord.save();
          user = pendingRecord;
          linkedByInvitation = true;
        }
      }
      if (!linkedByInvitation) {
        user = await UserModel.create({
          clerkId,
          email: primaryEmail || undefined,
          firstName,
          lastName,
          imageUrl,
          role: isConfiguredAdmin ? UserRoles.SUPER_ADMIN : UserRoles.ATHLETE,
          lastLoginAt: new Date(),
        });
      }
    } catch (userCreateErr) {
      if (userCreateErr.code === 11000) {
        user = await UserModel.findOne({ clerkId });
        if (!user) throw userCreateErr;
      } else {
        throw userCreateErr;
      }
    }

    const initialDisplayName =
      (firstName ? `${firstName} ${lastName}`.trim() : '') ||
      (primaryEmail ? primaryEmail.split('@')[0] : '') ||
      `Reaper_${clerkId.slice(-6)}`;

    profile = await findOrCreateProfile({
      userId: user._id,
      clerkId,
      displayName: initialDisplayName,
      avatarUrl: imageUrl,
      reaperRank: 'TRAINEE',
      currentLevel: 1,
      totalXp: 0,
    });
  } else {
    // Re-resolve Clerk identity details for existing records. Stored emails can
    // be stale or missing, and bootstrap promotion must follow the live account.
    try {
      const clerkUser = await clerkClient.users.getUser(clerkId);
      const primaryEmailAddress =
        clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
        clerkUser.emailAddresses?.[0];
      if (primaryEmailAddress?.verification?.status === 'verified' && primaryEmailAddress.emailAddress) {
        verifiedPrimaryEmail = primaryEmailAddress.emailAddress;
      }
    } catch (clerkErr) {
      console.warn('[Auth Middleware] Clerk identity refresh note:', clerkErr.message);
    }

    // Update lastLoginAt asynchronously
    UserModel.updateOne({ _id: user._id }, { lastLoginAt: new Date() }).exec();
    profile = await ProfileModel.findOne({ userId: user._id });

    // Ensure profile exists if somehow missing
    if (!profile) {
      profile = await findOrCreateProfile({
        userId: user._id,
        clerkId,
        displayName: `${user.firstName} ${user.lastName}`.trim() || `Reaper_${clerkId.slice(-6)}`,
        avatarUrl: user.imageUrl,
        reaperRank: 'TRAINEE',
        currentLevel: 1,
      });
    }
  }

  const isConfiguredAdmin = isConfiguredSuperAdmin(
    clerkId,
    verifiedPrimaryEmail
  );
  if (isConfiguredAdmin && user.role !== UserRoles.SUPER_ADMIN) {
    user.role = UserRoles.SUPER_ADMIN;
    await user.save();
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
  isConfiguredSuperAdmin,
  findOrCreateProfile,
};
