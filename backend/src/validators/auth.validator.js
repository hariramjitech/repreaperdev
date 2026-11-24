const { z } = require('zod');

/**
 * Auth-domain validators.
 * Profile-specific validators live in profile.validator.js.
 * These are kept for backward compatibility with auth.routes.js.
 */

const updateProfileSchema = z.object({
  body: z.object({
    displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(50).optional(),
    bio: z.string().max(500, 'Bio cannot exceed 500 characters').optional(),
    experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
    primaryGoal: z.enum(['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH']).optional(),
    equipmentAccess: z.array(z.string()).optional(),
    trainingDaysPerWeek: z.number().int().min(1).max(7).optional(),
    timezone: z.string().trim().max(100).optional(),
    preferredUnits: z.enum(['METRIC_KG', 'IMPERIAL_LBS']).optional(),
    privacyVisibility: z.enum(['PUBLIC', 'FRIENDS_ONLY', 'PRIVATE']).optional(),
  }),
});

const onboardingSchema = z.object({
  body: z.object({
    displayName: z.string().trim().min(2).max(50).optional(),
    experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
    primaryGoal: z.enum(['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH']),
    equipmentAccess: z.array(z.string()).min(1, 'Select at least one equipment type').default(['BODYWEIGHT']),
    trainingDaysPerWeek: z.number().int().min(1).max(7).default(4),
    preferredUnits: z.enum(['METRIC_KG', 'IMPERIAL_LBS']).default('METRIC_KG'),
  }),
});

module.exports = {
  updateProfileSchema,
  onboardingSchema,
};
