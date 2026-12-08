const { ProfileModel } = require('../models/profile.model');
const { UserModel, UserRoles } = require('../models/user.model');
const { buildEnrichedProfilePayload } = require('../constants/ranks.constants');
const progressionService = require('./progression.service');
const { cascadeDeleteUser, isClerkUserDeleted } = require('./userDeletion.service');
const ApiError = require('../utils/ApiError');

// ───────────────── Equipment Access Values ─────────────────

const VALID_EQUIPMENT = [
  'BODYWEIGHT',
  'DUMBBELLS',
  'BARBELL',
  'KETTLEBELL',
  'CABLES',
  'MACHINES',
  'RESISTANCE_BANDS',
  'PULL_UP_BAR',
  'FULL_GYM',
];

/**
 * Ensures a display name is unique (case-insensitive). If the conflicting profile
 * belongs to an orphaned user whose Clerk account no longer exists, purges that
 * stale user so the display name can be reclaimed.
 */
async function ensureDisplayNameAvailable(trimmed, excludeProfileId) {
  const existing = await ProfileModel.findOne({
    displayName: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, 'i') },
    _id: { $ne: excludeProfileId },
  }).lean();

  if (!existing) return;

  const ownerUser = existing.userId
    ? await UserModel.findById(existing.userId).lean()
    : null;

  if (!ownerUser) {
    await ProfileModel.deleteOne({ _id: existing._id });
    return;
  }

  if (await isClerkUserDeleted(ownerUser)) {
    await cascadeDeleteUser(ownerUser._id, {
      deleteClerk: false,
      allowDeleteSuperAdmin: true,
      writeAuditLog: false,
      reason: 'Auto-cleanup of orphaned user deleted in Clerk',
    });
    return;
  }

  throw ApiError.conflict('That display name is already taken. Please choose another.');
}

// ───────────────── Profile Service ─────────────────

/**
 * Retrieves the authenticated user's own profile with rank metadata.
 */
async function getMyProfile(userId) {
  const rawProfileQuery = ProfileModel.findOne({ userId });
  const [rawProfile, user] = await Promise.all([
    rawProfileQuery && typeof rawProfileQuery.then === 'function'
      ? rawProfileQuery
      : typeof rawProfileQuery?.lean === 'function'
        ? rawProfileQuery.lean()
        : rawProfileQuery,
    UserModel.findById(userId).select('role email firstName lastName imageUrl isMinor').lean(),
  ]);
  if (!rawProfile) {
    throw ApiError.notFound('Profile not found. Please sync your account first.');
  }
  const reconciled = await progressionService
    .reconcileProfileFromLedger(userId, { profile: rawProfile })
    .catch(() => rawProfile);
  const enriched = enrichProfileWithRankData(reconciled || rawProfile);
  return {
    ...enriched,
    user,
    role: user?.role || (reconciled?.isCoach ? 'COACH' : 'ATHLETE'),
    isCoach: user?.role === 'COACH' || Boolean(reconciled?.isCoach),
  };
}

/**
 * Retrieves a public profile by userId or profileId.
 * Respects privacy settings — returns minimal data for PRIVATE profiles.
 */
async function getPublicProfile(targetUserId, requestingUserId) {
  const profile = await ProfileModel.findOne({ userId: targetUserId }).lean();
  if (!profile) {
    throw ApiError.notFound('Athlete profile not found.');
  }
  const user = await UserModel.findById(targetUserId).select('isMinor').lean();

  // Owner always gets full profile
  if (profile.userId.toString() === requestingUserId?.toString()) {
    return enrichProfileWithRankData(profile);
  }

  // Friends-only profiles stay hidden until friend relationships are implemented.
  if (user?.isMinor || profile.privacyVisibility !== 'PUBLIC') {
    return {
      _id: profile._id,
      displayName: user?.isMinor ? 'Private Athlete' : profile.displayName,
      reaperRank: profile.reaperRank,
      currentLevel: profile.currentLevel,
      privacyVisibility: user?.isMinor ? 'PRIVATE' : profile.privacyVisibility,
      isRestricted: true,
    };
  }

  return enrichProfileWithRankData(profile);
}

/**
 * Updates profile fields.  Validates equipment values and enforces
 * minor-account privacy restrictions.
 */
async function updateProfile(userId, updates, isMinor) {
  const profile = await ProfileModel.findOne({ userId });
  if (!profile) {
    throw ApiError.notFound('Profile not found.');
  }

  // Apply safe updates
  if (updates.displayName !== undefined) {
    const trimmed = updates.displayName.trim();
    if (trimmed.length < 2 || trimmed.length > 50) {
      throw ApiError.badRequest('Display name must be 2-50 characters.');
    }

    // Check uniqueness (case-insensitive)
    await ensureDisplayNameAvailable(trimmed, profile._id);

    profile.displayName = trimmed;
  }

  if (updates.bio !== undefined) {
    profile.bio = updates.bio.slice(0, 500);
  }

  if (updates.experienceLevel !== undefined) {
    profile.experienceLevel = updates.experienceLevel;
  }

  if (updates.primaryGoal !== undefined) {
    profile.primaryGoal = updates.primaryGoal;
  }

  if (updates.equipmentAccess !== undefined) {
    if (!Array.isArray(updates.equipmentAccess)) {
      throw ApiError.badRequest('equipmentAccess must be an array.');
    }
    const invalid = updates.equipmentAccess.filter((e) => !VALID_EQUIPMENT.includes(e));
    if (invalid.length > 0) {
      throw ApiError.badRequest(`Invalid equipment type(s): ${invalid.join(', ')}`);
    }
    profile.equipmentAccess = updates.equipmentAccess;
  }

  if (updates.trainingDaysPerWeek !== undefined) {
    profile.trainingDaysPerWeek = Math.max(1, Math.min(7, Number(updates.trainingDaysPerWeek)));
  }

  if (updates.preferredUnits !== undefined) {
    profile.preferredUnits = updates.preferredUnits;
  }

  if (updates.timezone !== undefined) {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: updates.timezone });
      profile.timezone = updates.timezone;
    } catch {
      profile.timezone = 'UTC';
    }
  }

  if (isMinor) {
    profile.privacyVisibility = 'PRIVATE';
  } else if (updates.privacyVisibility !== undefined) {
    profile.privacyVisibility = updates.privacyVisibility;
  }

  // Handle role / isCoach update
  let updatedRole = undefined;
  if (!isMinor && (updates.role !== undefined || updates.isCoach !== undefined)) {
    const targetRole = updates.role || (updates.isCoach ? UserRoles.COACH : UserRoles.ATHLETE);
    const userDoc = await UserModel.findById(userId);
    const hasElevatedRole =
      userDoc &&
      [UserRoles.ADMIN, UserRoles.SUPER_ADMIN, UserRoles.ORGANIZER].includes(userDoc.role);
    if (userDoc && !hasElevatedRole) {
      if (targetRole === UserRoles.COACH || targetRole === UserRoles.ATHLETE) {
        userDoc.role = targetRole;
        await userDoc.save();
        updatedRole = targetRole;
      }
    } else if (userDoc) {
      updatedRole = userDoc.role;
    }
    profile.isCoach = targetRole === UserRoles.COACH;
  }

  // Update biometric & fitness fields
  if (updates.height !== undefined) profile.height = updates.height;
  if (updates.weight !== undefined) profile.weight = updates.weight;
  if (updates.targetWeight !== undefined) profile.targetWeight = updates.targetWeight;
  if (updates.bodyFatPercentage !== undefined) profile.bodyFatPercentage = updates.bodyFatPercentage;
  if (updates.gender !== undefined) profile.gender = updates.gender;
  if (updates.age !== undefined) profile.age = updates.age;
  if (updates.fitnessGoals !== undefined) profile.fitnessGoals = updates.fitnessGoals;
  if (updates.trainingSplit !== undefined) profile.trainingSplit = updates.trainingSplit;
  if (updates.activityLevel !== undefined) profile.activityLevel = updates.activityLevel;
  if (updates.dietaryPreference !== undefined) profile.dietaryPreference = updates.dietaryPreference;
  if (updates.dailyCalorieTarget !== undefined) profile.dailyCalorieTarget = updates.dailyCalorieTarget;
  if (updates.dailyWaterTargetLiters !== undefined) profile.dailyWaterTargetLiters = updates.dailyWaterTargetLiters;
  if (updates.injuriesOrLimitations !== undefined) profile.injuriesOrLimitations = updates.injuriesOrLimitations;

  // Gym affiliation & coach info
  if (updates.gymAffiliation !== undefined) profile.gymAffiliation = updates.gymAffiliation.trim();
  if (updates.gymLocation !== undefined) profile.gymLocation = updates.gymLocation.trim();
  if (updates.coachSpecialty !== undefined) profile.coachSpecialty = updates.coachSpecialty.trim();
  if (updates.coachBio !== undefined) profile.coachBio = updates.coachBio.slice(0, 1000);
  if (updates.coachingExperienceYears !== undefined) profile.coachingExperienceYears = updates.coachingExperienceYears;
  if (updates.certifications !== undefined && Array.isArray(updates.certifications)) {
    profile.certifications = updates.certifications;
  }

  await profile.save();
  const enriched = enrichProfileWithRankData(profile.toObject());
  const currentUser = await UserModel.findById(userId).select('role email firstName lastName imageUrl isMinor').lean();
  return {
    ...enriched,
    user: currentUser,
    role: currentUser?.role || updatedRole || (profile.isCoach ? 'COACH' : 'ATHLETE'),
    isCoach: currentUser?.role === 'COACH' || Boolean(profile.isCoach),
  };
}

/**
 * Completes the onboarding wizard.
 * Sets core training preferences and flips isOnboardingCompleted.
 */
async function completeOnboarding(userId, data, isMinor) {
  const profile = await ProfileModel.findOne({ userId });
  if (!profile) {
    throw ApiError.notFound('Profile not found.');
  }

  if (profile.isOnboardingCompleted) {
    throw ApiError.badRequest('Onboarding has already been completed.');
  }

  // Display name uniqueness check (if provided)
  if (data.displayName) {
    const trimmed = data.displayName.trim();
    await ensureDisplayNameAvailable(trimmed, profile._id);
    profile.displayName = trimmed;
  }

  // Required onboarding fields
  profile.experienceLevel = data.experienceLevel;
  profile.primaryGoal = data.primaryGoal;
  profile.trainingDaysPerWeek = Math.max(1, Math.min(7, Number(data.trainingDaysPerWeek || 4)));

  // Optional with defaults
  if (data.equipmentAccess && Array.isArray(data.equipmentAccess) && data.equipmentAccess.length > 0) {
    const invalid = data.equipmentAccess.filter((e) => !VALID_EQUIPMENT.includes(e));
    if (invalid.length > 0) {
      throw ApiError.badRequest(`Invalid equipment type(s): ${invalid.join(', ')}`);
    }
    profile.equipmentAccess = data.equipmentAccess;
  }

  if (data.preferredUnits) {
    profile.preferredUnits = data.preferredUnits;
  }

  if (data.timezone) {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: data.timezone });
      profile.timezone = data.timezone;
    } catch {
      profile.timezone = 'UTC';
    }
  }

  // Minor safety: force PRIVATE
  if (isMinor) {
    profile.privacyVisibility = 'PRIVATE';
  }

  profile.isOnboardingCompleted = true;
  await profile.save();

  return enrichProfileWithRankData(profile.toObject());
}

/**
 * Admin: get profile by any userId for management.
 */
async function getProfileByUserIdAdmin(targetUserId) {
  const profile = await ProfileModel.findOne({ userId: targetUserId }).lean();
  if (!profile) {
    throw ApiError.notFound('Profile not found for this user.');
  }
  return enrichProfileWithRankData(profile);
}

// ───────────────────── Helpers ─────────────────────

/**
 * Enriches a profile document with computed rank metadata:
 * level progress, rank info, next rank threshold, and Blood Ascendance gating.
 */
function enrichProfileWithRankData(profile) {
  return buildEnrichedProfilePayload(profile);
}

/**
 * Permanently deletes an authenticated user's own account and cascades across all data.
 */
async function deleteMyAccount(userId, ipAddress = null) {
  return cascadeDeleteUser(userId, {
    actorId: userId,
    ipAddress,
    reason: 'Self-service DPDP account deletion',
    deleteClerk: true,
    allowDeleteSuperAdmin: false,
    writeAuditLog: false,
  });
}

/**
 * Escapes special regex characters in a string.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  getMyProfile,
  getPublicProfile,
  updateProfile,
  completeOnboarding,
  deleteMyAccount,
  getProfileByUserIdAdmin,
  enrichProfileWithRankData,
  VALID_EQUIPMENT,
};
