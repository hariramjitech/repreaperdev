const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { UserModel, UserRoles, UserStatuses } = require('../models/user.model');
const { ProfileModel } = require('../models/profile.model');
const {
  getClerkClientForRequest,
  findUserByClerkIdentity,
  linkClerkIdentity,
  assertActiveUserStatus,
} = require('../middleware/auth.middleware');
const { buildEnrichedProfilePayload } = require('../constants/ranks.constants');
const { getPermissionsForRole } = require('../constants/roles.constants');
const { getUserEntitlements } = require('../constants/features.constants');
const progressionService = require('../services/progression.service');
const profileService = require('../services/profile.service');
const { isSafeHttpUrl } = require('../utils/urlValidator');
const config = require('../config/env');

function enrichProfile(profile) {
  return buildEnrichedProfilePayload(profile);
}

function resolveValidTimezone(rawTimezone, fallback = 'UTC') {
  if (typeof rawTimezone !== 'string') return fallback;
  const trimmed = rawTimezone.trim();
  if (!trimmed) return fallback;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return trimmed;
  } catch {
    return fallback;
  }
}

/**
 * @desc Get currently authenticated user and linked profile
 * @route GET /api/v1/auth/me
 * @access Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  const reconciledProfile = req.profile
    ? await progressionService
        .reconcileProfileFromLedger(user._id, { profile: req.profile })
        .catch(() => req.profile)
    : req.profile;
  const profile = enrichProfile(reconciledProfile || req.profile);

  return ApiResponse.success(res, {
    user,
    profile,
    permissions: getPermissionsForRole(user?.role),
    entitlements: getUserEntitlements(user),
  }, 'User profile retrieved successfully');
});

/**
 * @desc Explicit sync with Clerk user data
 * @route POST /api/v1/auth/sync
 * @access Private
 */
const syncUser = asyncHandler(async (req, res) => {
  const clerkId = req.auth?.userId || req.user?.clerkId;
  if (!clerkId) {
    throw ApiError.unauthorized('No authenticated Clerk user ID found');
  }
  const clerkProvider = req.clerkProvider || 'athlete';
  const requestClerkClient = getClerkClientForRequest(req);

  const body = req.body || {};
  let primaryEmail = '';
  let verifiedPrimaryEmail = '';
  let firstName = typeof body.firstName === 'string' ? body.firstName.trim().slice(0, 100) : '';
  let lastName = typeof body.lastName === 'string' ? body.lastName.trim().slice(0, 100) : '';
  let imageUrl = isSafeHttpUrl(body.imageUrl) ? body.imageUrl.trim() : null;

  // Retrieve user details from Clerk SDK if available
  try {
    const clerkUser = await requestClerkClient.users.getUser(clerkId);
    const primaryEmailAddress =
      clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
      clerkUser.emailAddresses?.[0];
    if (primaryEmailAddress?.verification?.status === 'verified') {
      primaryEmail = primaryEmailAddress.emailAddress || '';
      verifiedPrimaryEmail = primaryEmail;
    }
    firstName = clerkUser.firstName || firstName;
    lastName = clerkUser.lastName || lastName;
    imageUrl = clerkUser.imageUrl || imageUrl;
  } catch (clerkErr) {
    console.warn('[Sync User] Clerk getUser note:', clerkErr.message);
  }

  let user = await findUserByClerkIdentity(clerkId, clerkProvider, { lean: false });
  if (!user && primaryEmail) {
    user = await UserModel.findOne({ email: primaryEmail.trim().toLowerCase() });
    assertActiveUserStatus(user);
    if (user?.status === 'PENDING_INVITATION') {
      user.clerkId = clerkId;
      user.clerkProvider = clerkProvider;
      user.status = 'ACTIVE';
    } else if (user) {
      await linkClerkIdentity(user, clerkId, clerkProvider);
    }
  }

  if (!user) {
    try {
      user = await UserModel.create({
        clerkId,
        clerkProvider,
        email: primaryEmail || undefined,
        firstName,
        lastName,
        imageUrl,
        lastLoginAt: new Date(),
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      user = await findUserByClerkIdentity(clerkId, clerkProvider, { lean: false });
      if (!user && primaryEmail) {
        user = await UserModel.findOne({ email: primaryEmail.trim().toLowerCase() });
        assertActiveUserStatus(user);
        if (user) await linkClerkIdentity(user, clerkId, clerkProvider);
      }
      if (!user) throw error;
    }
  }

  assertActiveUserStatus(user);

  user.email = primaryEmail || user.email;
  user.firstName = firstName || user.firstName;
  user.lastName = lastName || user.lastName;
  user.imageUrl = imageUrl || user.imageUrl;
  user.lastLoginAt = new Date();

  const isConfiguredAdmin =
    config.ADMIN_CLERK_USER_IDS.includes(clerkId) ||
    (verifiedPrimaryEmail &&
      config.SUPER_ADMIN_EMAILS.includes(verifiedPrimaryEmail.trim().toLowerCase()));
  if (isConfiguredAdmin && user.role !== UserRoles.SUPER_ADMIN) {
    user.role = UserRoles.SUPER_ADMIN;
  }
  await user.save();

  let profile = await ProfileModel.findOne({ userId: user._id });
  if (!profile) {
    const defaultDisplayName =
      (firstName ? `${firstName} ${lastName}`.trim() : '') ||
      primaryEmail.split('@')[0] ||
      `Reaper_${clerkId.slice(-6)}`;

    profile = await ProfileModel.create({
      userId: user._id,
      clerkId,
      displayName: defaultDisplayName,
      avatarUrl: imageUrl,
      timezone: resolveValidTimezone(body.timezone, 'UTC'),
      reaperRank: 'TRAINEE',
      currentLevel: 1,
      totalXp: 0,
    });
  } else {
    let profileModified = false;
    if (!profile.avatarUrl && imageUrl) {
      profile.avatarUrl = imageUrl;
      profileModified = true;
    }
    const validTimezone = resolveValidTimezone(body.timezone, null);
    if (validTimezone && profile.timezone !== validTimezone) {
      profile.timezone = validTimezone;
      profileModified = true;
    }
    if (profileModified) {
      await profile.save();
    }
  }

  const reconciledProfile = profile
    ? await progressionService
        .reconcileProfileFromLedger(user._id, { profile })
        .catch(() => profile)
    : profile;

  return ApiResponse.success(res, {
    user,
    profile: enrichProfile(reconciledProfile || profile),
  }, 'User synchronized successfully');
});

/**
 * @desc Update athlete profile settings
 * @route PATCH /api/v1/auth/profile
 * @access Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.updateProfile(
    req.user._id,
    req.validated?.body || req.body,
    req.user.isMinor
  );

  return ApiResponse.success(res, profile, 'Profile updated successfully');
});

/**
 * @desc Complete onboarding flow
 * @route POST /api/v1/auth/onboarding
 * @access Private
 */
const completeOnboarding = asyncHandler(async (req, res) => {
  const profile = await profileService.completeOnboarding(
    req.user._id,
    req.validated?.body || req.body,
    req.user.isMinor
  );

  return ApiResponse.success(res, profile, 'Onboarding completed successfully');
});

module.exports = {
  enrichProfile,
  getMe,
  syncUser,
  updateProfile,
  completeOnboarding,
};
