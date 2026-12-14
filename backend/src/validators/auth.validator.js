const { z } = require('zod');
const { EquipmentTypes, SkillLevels } = require('../models/exercise.model');
const {
  PrimaryGoals,
  PreferredUnits,
  PrivacyVisibilities,
} = require('../models/profile.model');

/**
 * Auth-domain validators.
 * Profile-specific validators live in profile.validator.js.
 * These are kept for backward compatibility with auth.routes.js.
 */

const updateProfileSchema = z.object({
  body: z.object({
    displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(50).optional(),
    bio: z.string().max(500, 'Bio cannot exceed 500 characters').optional(),
    experienceLevel: z.enum(SkillLevels).optional(),
    primaryGoal: z.enum(PrimaryGoals).optional(),
    equipmentAccess: z.array(z.enum(EquipmentTypes)).optional(),
    trainingDaysPerWeek: z.number().int().min(1).max(7).optional(),
    timezone: z.string().trim().max(100).optional(),
    preferredUnits: z.enum(PreferredUnits).optional(),
    privacyVisibility: z.enum(PrivacyVisibilities).optional(),
  }),
});

const onboardingSchema = z.object({
  body: z.object({
    displayName: z.string().trim().min(2).max(50).optional(),
    experienceLevel: z.enum(SkillLevels),
    primaryGoal: z.enum(PrimaryGoals),
    equipmentAccess: z.array(z.enum(EquipmentTypes)).min(1, 'Select at least one equipment type').default(['BODYWEIGHT']),
    trainingDaysPerWeek: z.number().int().min(1).max(7).default(4),
    preferredUnits: z.enum(PreferredUnits).default('METRIC_KG'),
  }),
});

module.exports = {
  updateProfileSchema,
  onboardingSchema,
};
