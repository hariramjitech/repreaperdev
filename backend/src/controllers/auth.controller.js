const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { UserModel } = require('../models/user.model');
const { ProfileModel } = require('../models/profile.model');
const { clerkClient } = require('../middleware/auth.middleware');

/**
 * @desc Get currently authenticated user and linked profile
 * @route GET /api/v1/auth/me
 * @access Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  const profile = req.profile;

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
  const clerkId = req.auth.userId;

  // Retrieve user details from Clerk
  const clerkUser = await clerkClient.users.getUser(clerkId);
  const primaryEmail = clerkUser.emailAddresses?.find(
    (e) => e.id === clerkUser.primaryEmailAddressId
  )?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress || '';

  const firstName = clerkUser.firstName || '';
  const lastName = clerkUser.lastName || '';
  const imageUrl = clerkUser.imageUrl || null;

  let user = await UserModel.findOne({ clerkId });
  if (!user) {
    user = await UserModel.create({
      clerkId,
      email: primaryEmail || undefined,
      firstName,
      lastName,
      imageUrl,
      lastLoginAt: new Date(),
    });
  } else {
    user.email = primaryEmail || user.email;
    user.firstName = firstName || user.firstName;
    user.lastName = lastName || user.lastName;
    user.imageUrl = imageUrl || user.imageUrl;
    user.lastLoginAt = new Date();
    await user.save();
  }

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
      reaperRank: 'TRAINEE',
      currentLevel: 1,
      totalXp: 0,
    });
  } else if (!profile.avatarUrl && imageUrl) {
    profile.avatarUrl = imageUrl;
    await profile.save();
  }

  return ApiResponse.success(res, {
    user,
    profile,
  }, 'User synchronized successfully');
});

/**
 * @desc Update athlete profile settings
 * @route PATCH /api/v1/auth/profile
 * @access Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const {
    displayName,
    bio,
    experienceLevel,
    primaryGoal,
    equipmentAccess,
    trainingDaysPerWeek,
    preferredUnits,
    privacyVisibility,
  } = req.body;

  const profile = await ProfileModel.findOne({ userId: req.user._id });
  if (!profile) {
    throw ApiError.notFound('Profile record not found');
  }

  if (displayName !== undefined) profile.displayName = displayName.trim();
  if (bio !== undefined) profile.bio = bio.slice(0, 500);
  if (experienceLevel !== undefined) profile.experienceLevel = experienceLevel;
  if (primaryGoal !== undefined) profile.primaryGoal = primaryGoal;
  if (equipmentAccess !== undefined && Array.isArray(equipmentAccess)) {
    profile.equipmentAccess = equipmentAccess;
  }
  if (trainingDaysPerWeek !== undefined) {
    profile.trainingDaysPerWeek = Math.max(1, Math.min(7, Number(trainingDaysPerWeek)));
  }
  if (preferredUnits !== undefined) profile.preferredUnits = preferredUnits;
  if (privacyVisibility !== undefined) profile.privacyVisibility = privacyVisibility;

  await profile.save();

  return ApiResponse.success(res, profile, 'Profile updated successfully');
});

/**
 * @desc Complete onboarding flow
 * @route POST /api/v1/auth/onboarding
 * @access Private
 */
const completeOnboarding = asyncHandler(async (req, res) => {
  const {
    primaryGoal,
    experienceLevel,
    equipmentAccess,
    trainingDaysPerWeek,
    preferredUnits,
    displayName,
  } = req.body;

  let profile = await ProfileModel.findOne({ userId: req.user._id });
  if (!profile) {
    throw ApiError.notFound('Profile not found');
  }

  if (displayName) profile.displayName = displayName.trim();
  if (primaryGoal) profile.primaryGoal = primaryGoal;
  if (experienceLevel) profile.experienceLevel = experienceLevel;
  if (equipmentAccess && Array.isArray(equipmentAccess)) {
    profile.equipmentAccess = equipmentAccess;
  }
  if (trainingDaysPerWeek) {
    profile.trainingDaysPerWeek = Math.max(1, Math.min(7, Number(trainingDaysPerWeek)));
  }
  if (preferredUnits) profile.preferredUnits = preferredUnits;

  profile.isOnboardingCompleted = true;
  await profile.save();

  return ApiResponse.success(res, profile, 'Onboarding completed successfully');
});

module.exports = {
  getMe,
  syncUser,
  updateProfile,
  completeOnboarding,
};
