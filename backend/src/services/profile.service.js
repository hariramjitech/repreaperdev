const { ProfileModel } = require('../models/profile.model');
const { UserModel, UserRoles } = require('../models/user.model');
const { getRankForXp, calculateLevelFromXp } = require('../constants/ranks.constants');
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

// ───────────────── Profile Service ─────────────────

/**
 * Retrieves the authenticated user's own profile with rank metadata.
 */
async function getMyProfile(userId) {
  const profile = await ProfileModel.findOne({ userId }).lean();
  if (!profile) {
    throw ApiError.notFound('Profile not found. Please sync your account first.');
  }
  return enrichProfileWithRankData(profile);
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
    const existing = await ProfileModel.findOne({
      displayName: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, 'i') },
      _id: { $ne: profile._id },
    }).lean();
    if (existing) {
      throw ApiError.conflict('That display name is already taken. Please choose another.');
    }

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

  if (isMinor) {
    profile.privacyVisibility = 'PRIVATE';
  } else if (updates.privacyVisibility !== undefined) {
    profile.privacyVisibility = updates.privacyVisibility;
  }

  await profile.save();
  return enrichProfileWithRankData(profile.toObject());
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
    const existing = await ProfileModel.findOne({
      displayName: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, 'i') },
      _id: { $ne: profile._id },
    }).lean();
    if (existing) {
      throw ApiError.conflict('That display name is already taken. Please choose another.');
    }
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
 * level progress, rank info, next rank threshold.
 */
function enrichProfileWithRankData(profile) {
  const totalXp = profile.totalXp || 0;
  const levelData = calculateLevelFromXp(totalXp);
  const currentRank = getRankForXp(totalXp);

  // Find next rank (if exists)
  const { REAPER_RANKS } = require('../constants/ranks.constants');
  const currentRankIndex = REAPER_RANKS.findIndex((r) => r.id === currentRank.id);
  const nextRank = currentRankIndex < REAPER_RANKS.length - 1
    ? REAPER_RANKS[currentRankIndex + 1]
    : null;

  // Compute rank progress percent (XP within current rank tier)
  const rankXpEarned = totalXp - currentRank.minXp;
  const rankXpRange = currentRank.nextBandXp
    ? currentRank.nextBandXp - currentRank.minXp
    : null;
  const rankProgressPercent = rankXpRange
    ? Math.min(100, Math.round((rankXpEarned / rankXpRange) * 100))
    : 100;

  return {
    ...profile,
    // Computed rank fields
    currentLevel: levelData.level,
    reaperRank: currentRank.id,
    rankInfo: {
      id: currentRank.id,
      name: currentRank.name,
      title: currentRank.title,
      badgeColor: currentRank.badgeColor,
      borderStyle: currentRank.borderStyle,
      cosmetics: currentRank.cosmetics,
      estimatedTime: currentRank.estimatedTime,
      rankProgressPercent,
    },
    levelProgress: {
      level: levelData.level,
      currentLevelXp: levelData.currentLevelXp,
      nextLevelXp: levelData.nextLevelXp,
      progressPercent: levelData.progressPercent,
    },
    nextRankInfo: nextRank
      ? {
          id: nextRank.id,
          name: nextRank.name,
          minXp: nextRank.minXp,
          xpRemaining: Math.max(0, nextRank.minXp - totalXp),
        }
      : null,
  };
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
  getProfileByUserIdAdmin,
  enrichProfileWithRankData,
  VALID_EQUIPMENT,
};
