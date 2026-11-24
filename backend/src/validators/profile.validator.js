const { z } = require('zod');

// ───────────── Valid Equipment Types ─────────────

const VALID_EQUIPMENT_ENUM = z.enum([
  'BODYWEIGHT',
  'DUMBBELLS',
  'BARBELL',
  'KETTLEBELL',
  'CABLES',
  'MACHINES',
  'RESISTANCE_BANDS',
  'PULL_UP_BAR',
  'FULL_GYM',
]);

// ───────────── Update Profile Schema ─────────────

const updateProfileSchema = z.object({
  body: z.object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(50, 'Display name cannot exceed 50 characters')
      .optional(),
    bio: z
      .string()
      .max(500, 'Bio cannot exceed 500 characters')
      .optional(),
    experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
    primaryGoal: z.enum(['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH']).optional(),
    equipmentAccess: z
      .array(VALID_EQUIPMENT_ENUM)
      .min(1, 'Select at least one equipment type')
      .optional(),
    trainingDaysPerWeek: z.number().int().min(1).max(7).optional(),
    timezone: z.string().trim().max(100).optional(),
    preferredUnits: z.enum(['METRIC_KG', 'IMPERIAL_LBS']).optional(),
    privacyVisibility: z.enum(['PUBLIC', 'FRIENDS_ONLY', 'PRIVATE']).optional(),
    // Biometric & Fitness Metrics
    height: z.number().min(30).max(300).nullable().optional(),
    weight: z.number().min(20).max(500).nullable().optional(),
    targetWeight: z.number().min(20).max(500).nullable().optional(),
    bodyFatPercentage: z.number().min(1).max(75).nullable().optional(),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY', '']).optional(),
    age: z.number().int().min(10).max(120).nullable().optional(),
    fitnessGoals: z.array(z.string()).optional(),
    trainingSplit: z.string().max(50).optional(),
    activityLevel: z.enum(['SEDENTARY', 'LIGHT', 'MODERATE', 'VERY_ACTIVE', 'EXTREME', '']).optional(),
    dietaryPreference: z.string().max(50).optional(),
    dailyCalorieTarget: z.number().int().min(500).max(15000).nullable().optional(),
    dailyWaterTargetLiters: z.number().min(0.5).max(20).nullable().optional(),
    injuriesOrLimitations: z.string().max(500).optional(),
    // Gym Affiliation & Coach Details
    gymAffiliation: z.string().max(100).optional(),
    gymLocation: z.string().max(100).optional(),
    isCoach: z.boolean().optional(),
    role: z.enum(['ATHLETE', 'COACH']).optional(),
    coachSpecialty: z.string().max(150).optional(),
    coachBio: z.string().max(1000).optional(),
    coachingExperienceYears: z.number().int().min(0).max(60).optional(),
    certifications: z.array(z.string()).optional(),
  }).strict(),
});

// ───────────── Onboarding Schema ─────────────

const onboardingSchema = z.object({
  body: z.object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(50, 'Display name cannot exceed 50 characters')
      .optional(),
    experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], {
      required_error: 'Experience level is required',
    }),
    primaryGoal: z.enum(['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH'], {
      required_error: 'Primary goal is required',
    }),
    equipmentAccess: z
      .array(VALID_EQUIPMENT_ENUM)
      .min(1, 'Select at least one equipment type')
      .default(['BODYWEIGHT']),
    trainingDaysPerWeek: z.number().int().min(1).max(7).default(4),
    timezone: z.string().trim().max(100).optional(),
    preferredUnits: z.enum(['METRIC_KG', 'IMPERIAL_LBS']).default('METRIC_KG'),
  }).strict(),
});

// ───────────── Param Validator ─────────────

const userIdParamSchema = z.object({
  params: z.object({
    userId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  }),
});

module.exports = {
  updateProfileSchema,
  onboardingSchema,
  userIdParamSchema,
};
