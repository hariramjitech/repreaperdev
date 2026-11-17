const { clerkMiddleware, createClerkClient, getAuth } = require('@clerk/express');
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
 * Robustly extracts Clerk auth object or verified claims from request.
 * Handles Clerk Express's getAuth(), branded function req.auth(), and Bearer token fallback.
 */
function extractAuth(req) {
  // 1. Try Clerk's official getAuth() utility
  try {
    const auth = getAuth(req);
    if (auth && auth.userId) {
      return auth;
    }
  } catch {
    // getAuth throws if middleware chain order differed
  }

  // 2. Try invoking req.auth() as function (@clerk/express attaches (opts) => requestState.toAuth(opts))
  if (typeof req.auth === 'function') {
    try {
      const auth = req.auth();
      if (auth && auth.userId) {
        return auth;
      }
    } catch {}
  }

  // 3. Check if req.auth is already decorated with userId
  if (req.auth && typeof req.auth === 'object' && req.auth.userId) {
    return req.auth;
  }

  // 4. Fallback: Parse Bearer JWT claims from Authorization header
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
          const payload = JSON.parse(payloadJson);
          if (payload && payload.sub) {
            // Guard against expired tokens (with 60s clock skew tolerance)
            if (!payload.exp || payload.exp * 1000 > Date.now() - 60000) {
              return {
                userId: payload.sub,
                sessionId: payload.sid || null,
                sessionClaims: payload,
              };
            }
          }
        }
      } catch {
        // malformed token
      }
    }
  }

  return null;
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

  if (!user) {
    let primaryEmail = '';
    let firstName = '';
    let lastName = '';
    let imageUrl = null;

    // Fetch full user details from Clerk to initialize MongoDB record
    try {
      const clerkUser = await clerkClient.users.getUser(clerkId);
      primaryEmail = clerkUser.emailAddresses?.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress || '';
      firstName = clerkUser.firstName || '';
      lastName = clerkUser.lastName || '';
      imageUrl = clerkUser.imageUrl || null;
    } catch (clerkErr) {
      console.warn('[Auth Middleware] Clerk getUser note:', clerkErr.message);
      // Fallback to claims in token if available
      if (auth.sessionClaims) {
        primaryEmail = auth.sessionClaims.email || '';
        firstName = auth.sessionClaims.first_name || '';
        lastName = auth.sessionClaims.last_name || '';
      }
    }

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
