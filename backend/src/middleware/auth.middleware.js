const { clerkMiddleware, createClerkClient } = require('@clerk/express');
const { UserModel, UserRoles, UserStatuses } = require('../models/user.model');
const { hasRoleOrHigher, hasPermission } = require('../constants/roles.constants');
const { ProfileModel } = require('../models/profile.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const config = require('../config/env');
const cache = require('../utils/cache');

const hasAthleteClerkConfig = Boolean(
  config.CLERK_SECRET_KEY && config.CLERK_PUBLISHABLE_KEY
);
const clerkClient = hasAthleteClerkConfig
  ? createClerkClient({
      secretKey: config.CLERK_SECRET_KEY,
      publishableKey: config.CLERK_PUBLISHABLE_KEY,
    })
  : null;
const hasAdminClerkConfig = Boolean(
  config.ADMIN_CLERK_SECRET_KEY && config.ADMIN_CLERK_PUBLISHABLE_KEY
);
const isSameClerkApp =
  hasAthleteClerkConfig &&
  hasAdminClerkConfig &&
  config.ADMIN_CLERK_SECRET_KEY === config.CLERK_SECRET_KEY &&
  config.ADMIN_CLERK_PUBLISHABLE_KEY === config.CLERK_PUBLISHABLE_KEY;
const adminClerkClient = isSameClerkApp
  ? clerkClient
  : hasAdminClerkConfig
    ? createClerkClient({
        secretKey: config.ADMIN_CLERK_SECRET_KEY,
        publishableKey: config.ADMIN_CLERK_PUBLISHABLE_KEY,
      })
    : null;

const getAuthorizedParties = (origin) => {
  if (config.ALLOW_VERCEL_PREVIEW_ORIGINS) return undefined;
  const baseOrigins = [origin, ...config.CORS_ORIGINS].filter(Boolean);
  if (baseOrigins.length === 0) return undefined;
  const parties =
    config.NODE_ENV === 'development'
      ? baseOrigins.flatMap((o) => [o, o.replace('localhost', '127.0.0.1')])
      : baseOrigins;
  const filtered = [...new Set(parties.filter(Boolean))];
  return filtered.length > 0 ? filtered : undefined;
};

const athleteClerkMiddleware = hasAthleteClerkConfig
  ? clerkMiddleware({
      clerkClient,
      secretKey: config.CLERK_SECRET_KEY,
      publishableKey: config.CLERK_PUBLISHABLE_KEY,
      authorizedParties: getAuthorizedParties(config.CLIENT_ORIGIN),
    })
  : null;
const adminClerkMiddleware = hasAdminClerkConfig
  ? clerkMiddleware({
      clerkClient: adminClerkClient,
      secretKey: config.ADMIN_CLERK_SECRET_KEY,
      publishableKey: config.ADMIN_CLERK_PUBLISHABLE_KEY,
      authorizedParties: getAuthorizedParties(config.ADMIN_CLIENT_ORIGIN),
    })
  : null;

function resolveClerkProvider(req) {
  const appHeader = req.get
    ? req.get('x-repreaper-app')
    : req.headers?.['x-repreaper-app'];
  if (appHeader === 'admin' || appHeader === 'athlete') return appHeader;

  const origin = req.get ? req.get('origin') : req.headers?.origin;
  return origin === config.ADMIN_CLIENT_ORIGIN ? 'admin' : 'athlete';
}

function clerkAuthMiddleware(req, res, next) {
  if (req.method === 'OPTIONS' || req.path === '/api/v1/health' || req.path === '/health') {
    return next();
  }

  const provider = resolveClerkProvider(req);
  if (provider === 'admin' && !adminClerkMiddleware) {
    return next(
      ApiError.serviceUnavailable(
        'The admin sign-in application is not configured on the API.',
        'ADMIN_AUTH_NOT_CONFIGURED'
      )
    );
  }
  if (provider === 'athlete' && !athleteClerkMiddleware) {
    return next(
      ApiError.serviceUnavailable(
        'Authentication service is not configured on the API.',
        'AUTH_NOT_CONFIGURED'
      )
    );
  }

  req.clerkProvider = provider;
  req.clerkClient = provider === 'admin' ? adminClerkClient : clerkClient;
  const middleware = provider === 'admin' ? adminClerkMiddleware : athleteClerkMiddleware;
  return middleware(req, res, next);
}

function getClerkClientForRequest(req) {
  return req.clerkClient || clerkClient;
}

async function execLean(queryOrPromise) {
  if (queryOrPromise && typeof queryOrPromise.lean === 'function') {
    return queryOrPromise.lean();
  }
  return queryOrPromise;
}

async function findUserByClerkIdentity(clerkId, provider = 'athlete', { lean = true } = {}) {
  const identities = [{ clerkIdentities: { $elemMatch: { provider, clerkId } } }];
  if (provider === 'athlete') {
    identities.push(
      { clerkId, clerkProvider: 'athlete' },
      { clerkId, clerkProvider: { $exists: false } }
    );
  } else {
    identities.push({ clerkId, clerkProvider: provider });
  }

  const query = UserModel.findOne({ $or: identities });
  return lean ? execLean(query) : query;
}

async function linkClerkIdentity(user, clerkId, provider = 'athlete') {
  const isPrimaryIdentity =
    user.clerkId === clerkId && (user.clerkProvider || 'athlete') === provider;
  user.clerkIdentities = user.clerkIdentities || [];
  const hasLinkedIdentity = user.clerkIdentities.some(
    (identity) => identity.provider === provider && identity.clerkId === clerkId
  );
  if (!isPrimaryIdentity && !hasLinkedIdentity) {
    user.clerkIdentities.push({ provider, clerkId });
    await user.save();
  }
  return user;
}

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
 * Throws 403 if the user record is suspended or soft-deleted.
 */
function assertActiveUserStatus(user) {
  if (!user) return;
  if (user.status === UserStatuses.SUSPENDED) {
    throw ApiError.forbidden('Your account has been suspended. Please contact support.', 'ACCOUNT_SUSPENDED');
  }
  if (user.status === UserStatuses.DELETED) {
    throw ApiError.forbidden('This account is no longer active.', 'ACCOUNT_DELETED');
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
  const clerkProvider = req.clerkProvider || 'athlete';
  const requestClerkClient = getClerkClientForRequest(req);

  // Find user in MongoDB
  let user = await findUserByClerkIdentity(clerkId, clerkProvider);
  let profile = null;
  let primaryEmail = user?.email || '';
  let verifiedPrimaryEmail = '';

  assertActiveUserStatus(user);

  if (!user) {
    let firstName = '';
    let lastName = '';
    let imageUrl = null;

    // Fetch full user details from Clerk to initialize MongoDB record
    try {
      const clerkUser = await requestClerkClient.users.getUser(clerkId);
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
          pendingRecord.clerkProvider = clerkProvider;
          pendingRecord.status = UserStatuses.ACTIVE;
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

      if (!linkedByInvitation && primaryEmail) {
        user = await UserModel.findOne({
          email: primaryEmail.trim().toLowerCase(),
          status: { $ne: 'PENDING_INVITATION' },
        });
        if (user) {
          assertActiveUserStatus(user);
          user.lastLoginAt = new Date();
          await linkClerkIdentity(user, clerkId, clerkProvider);
        }
      }

      if (!linkedByInvitation) {
        if (!user) {
          user = await UserModel.create({
            clerkId,
            clerkProvider,
            email: primaryEmail || undefined,
            firstName,
            lastName,
            imageUrl,
            role: isConfiguredAdmin ? UserRoles.SUPER_ADMIN : UserRoles.ATHLETE,
            lastLoginAt: new Date(),
          });
        }
      }
    } catch (userCreateErr) {
      if (userCreateErr.code === 11000) {
        user = await findUserByClerkIdentity(clerkId, clerkProvider);
        if (!user && primaryEmail) {
          user = await UserModel.findOne({ email: primaryEmail.trim().toLowerCase() });
          if (user) await linkClerkIdentity(user, clerkId, clerkProvider);
        }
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
    const profilePromise = execLean(ProfileModel.findOne({ userId: user._id }));

    // Only check Clerk for super-admin email promotion if allowlist is configured,
    // user is not yet SUPER_ADMIN, and user.email is missing or uncached.
    const needsSuperAdminEmailCheck =
      config.SUPER_ADMIN_EMAILS.length > 0 &&
      user.role !== UserRoles.SUPER_ADMIN;

    if (needsSuperAdminEmailCheck) {
      if (user.email) {
        verifiedPrimaryEmail = user.email;
      } else {
        const emailCacheKey = `clerk:verified_email:${clerkProvider}:${clerkId}`;
        const cachedEmail = await cache.getJson(emailCacheKey);
        if (cachedEmail && typeof cachedEmail.email === 'string') {
          verifiedPrimaryEmail = cachedEmail.email;
        } else {
          try {
            const clerkUser = await requestClerkClient.users.getUser(clerkId);
            const primaryEmailAddress =
              clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
              clerkUser.emailAddresses?.[0];
            if (primaryEmailAddress?.verification?.status === 'verified' && primaryEmailAddress.emailAddress) {
              verifiedPrimaryEmail = primaryEmailAddress.emailAddress;
            }
            await cache.setJson(emailCacheKey, { email: verifiedPrimaryEmail }, 300);
          } catch (clerkErr) {
            console.warn('[Auth Middleware] Clerk identity refresh note:', clerkErr.message);
          }
        }
      }
    }

    // Throttle lastLoginAt writes to at most once every 5 minutes per user
    const lastLoginAgeMs = user.lastLoginAt
      ? Date.now() - new Date(user.lastLoginAt).getTime()
      : Infinity;
    if (lastLoginAgeMs > 5 * 60 * 1000) {
      UserModel.updateOne({ _id: user._id }, { lastLoginAt: new Date() }).exec();
    }
    profile = await profilePromise;

    // Ensure profile exists if somehow missing
    if (!profile) {
      const fallbackName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
      profile = await findOrCreateProfile({
        userId: user._id,
        clerkId,
        displayName: fallbackName || `Reaper_${clerkId.slice(-6)}`,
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
    if (typeof user.save === 'function') {
      await user.save();
    } else if (typeof UserModel.updateOne === 'function') {
      await UserModel.updateOne({ _id: user._id }, { role: UserRoles.SUPER_ADMIN });
    }
  }

  assertActiveUserStatus(user);

  // Attach enriched objects to request
  req.user = user;
  req.profile = profile;
  next();
});

/**
 * Optional authentication middleware: attaches req.user/req.profile when a valid
 * Clerk session is present without failing anonymous requests on public routes.
 */
const optionalAuthenticateUser = (req, res, next) => {
  const auth = extractAuth(req);
  if (!auth || !auth.userId) {
    return next();
  }
  req.auth = auth;
  req.userId = auth.userId;
  return authenticateAndSyncUser(req, res, (err) => {
    if (err) {
      req.user = null;
      req.profile = null;
    }
    next();
  });
};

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

/**
 * Role-hierarchy middleware: allows users whose role meets or exceeds `minRole`.
 */
const requireMinRole = (minRole) => {
  return (req, res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    if (!hasRoleOrHigher(req.user.role, minRole)) {
      throw ApiError.forbidden(
        `Access denied. Minimum required role: [${minRole}]. Current role: [${req.user.role}].`
      );
    }

    next();
  };
};

/**
 * Permission-based RBAC middleware: checks declarative capability grants for the user's role.
 */
const requirePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const missing = requiredPermissions.filter((perm) => !hasPermission(req.user, perm));
    if (missing.length > 0) {
      throw ApiError.forbidden(
        `Access denied. Missing required permission(s): [${missing.join(', ')}].`
      );
    }

    next();
  };
};

module.exports = {
  clerkAuthMiddleware,
  requireApiAuth,
  authenticateAndSyncUser,
  optionalAuthenticateUser,
  requireRole,
  requireMinRole,
  requirePermission,
  clerkClient,
  adminClerkClient,
  getClerkClientForRequest,
  findUserByClerkIdentity,
  linkClerkIdentity,
  assertActiveUserStatus,
  resolveClerkProvider,
  isConfiguredSuperAdmin,
  findOrCreateProfile,
};
