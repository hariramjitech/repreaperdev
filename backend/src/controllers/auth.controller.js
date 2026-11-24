const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { UserModel, UserRoles } = require('../models/user.model');
const { ProfileModel } = require('../models/profile.model');
const {
  getClerkClientForRequest,
  findUserByClerkIdentity,
  linkClerkIdentity,
} = require('../middleware/auth.middleware');
const { calculateLevelFromXp, calculateBloodLevelFromBlood, RANK_BANDS } = require('../constants/ranks.constants');
const profileService = require('../services/profile.service');
const config = require('../config/env');

function enrichProfile(profile) {
  if (!profile) return null;
  const profileObj = profile.toObject ? profile.toObject() : { ...profile };
  const xpData = calculateLevelFromXp(profileObj.totalXp || 0);
  const bloodData = calculateBloodLevelFromBlood(profileObj.blood || 0);
  const nextRank = RANK_BANDS.find((b) => b.stage === xpData.stage + 1) || null;

  return {
    ...profileObj,
    currentLevel: xpData.level,
    reaperRank: xpData.rankId,
    rankInfo: {
      name: xpData.rank,
      id: xpData.rankId,
      stage: xpData.stage,
      badgeColor: xpData.stage === 7 ? '#E10600' : '#FFFFFF',
      description: xpData.description,
      feats: xpData.feats,
    },
    levelProgress: xpData,
    nextRankInfo: nextRank,
    isXpMaxed: xpData.isMaxXp || profileObj.isXpMaxed || false,
    blood: profileObj.blood || 0,
    bloodLevel: bloodData.bloodLevel,
    bloodRank: bloodData.bloodRankId,
    bloodInfo: bloodData,
  };
}

/**
 * @desc Get currently authenticated user and linked profile
 * @route GET /api/v1/auth/me
 * @access Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  const profile = enrichProfile(req.profile);

  return ApiResponse.success(res, {
    user,
    profile,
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
  let firstName = body.firstName || '';
  let lastName = body.lastName || '';
  let imageUrl = body.imageUrl || null;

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

  let user = await findUserByClerkIdentity(clerkId, clerkProvider);
  if (!user && primaryEmail) {
    user = await UserModel.findOne({ email: primaryEmail.trim().toLowerCase() });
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
      user = await findUserByClerkIdentity(clerkId, clerkProvider);
      if (!user && primaryEmail) {
        user = await UserModel.findOne({ email: primaryEmail.trim().toLowerCase() });
        if (user) await linkClerkIdentity(user, clerkId, clerkProvider);
      }
      if (!user) throw error;
    }
  }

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
      timezone: (body.timezone && typeof body.timezone === 'string') ? body.timezone.trim() : 'UTC',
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
    if (body.timezone && typeof body.timezone === 'string') {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: body.timezone.trim() });
        if (profile.timezone !== body.timezone.trim()) {
          profile.timezone = body.timezone.trim();
          profileModified = true;
        }
      } catch {
        // ignore invalid timezone
      }
    }
    if (profileModified) {
      await profile.save();
    }
  }

  return ApiResponse.success(res, {
    user,
    profile: enrichProfile(profile),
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
  getMe,
  syncUser,
  updateProfile,
  completeOnboarding,
};
