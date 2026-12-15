const { z } = require('zod');
const {
  MovementPatterns,
  EquipmentTypes,
  SkillLevels,
  LateralityTypes,
  ExerciseTypes,
  MechanicsTypes,
  ForceTypes,
} = require('../models/exercise.model');
const { EquivalenceTypes } = require('../models/exerciseSubstitution.model');
const { safeHttpUrl } = require('../utils/urlValidator');
const { normalizeEquipment } = require('../services/exercise/exerciseSearch.helper');

const createExerciseSchema = z.object({
  body: z
    .object({
      exerciseCode: z.string().trim().min(2).max(20).optional(),
      canonicalName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
      aliases: z.array(z.string().trim()).default([]),
      movementPattern: z.enum(MovementPatterns),
      primaryMuscle: z.string().trim().min(2),
      secondaryMuscles: z.array(z.string().trim()).default([]),
      equipmentRequired: z.enum(EquipmentTypes),
      skillLevel: z.enum(SkillLevels).default('BEGINNER'),
      laterality: z.enum(LateralityTypes).optional(),
      exerciseType: z.enum(ExerciseTypes).optional(),
      mechanics: z.enum(MechanicsTypes).optional(),
      force: z.enum(ForceTypes).optional(),
      instructions: z.array(z.string()).default([]),
      coachingCues: z.array(z.string()).default([]),
      contraindications: z.array(z.string()).default([]),
      imageDemoUrl: safeHttpUrl('Image demo must be a valid http(s) URL').nullable().optional().or(z.literal('')),
      videoDemoUrl: safeHttpUrl('Video demo must be a valid http(s) URL').nullable().optional().or(z.literal('')),
      isPublished: z.boolean().default(true),
    })
    .strict(),
});

const updateExerciseSchema = z.object({
  body: z
    .object({
      exerciseCode: z.string().trim().min(2).max(20).optional(),
      canonicalName: z.string().trim().min(2).max(100).optional(),
      aliases: z.array(z.string().trim()).optional(),
      movementPattern: z.enum(MovementPatterns).optional(),
      primaryMuscle: z.string().trim().min(2).optional(),
      secondaryMuscles: z.array(z.string().trim()).optional(),
      equipmentRequired: z.enum(EquipmentTypes).optional(),
      skillLevel: z.enum(SkillLevels).optional(),
      laterality: z.enum(LateralityTypes).optional(),
      exerciseType: z.enum(ExerciseTypes).optional(),
      mechanics: z.enum(MechanicsTypes).optional(),
      force: z.enum(ForceTypes).optional(),
      instructions: z.array(z.string()).optional(),
      coachingCues: z.array(z.string()).optional(),
      contraindications: z.array(z.string()).optional(),
      imageDemoUrl: safeHttpUrl('Image demo must be a valid http(s) URL').nullable().optional().or(z.literal('')),
      videoDemoUrl: safeHttpUrl('Video demo must be a valid http(s) URL').nullable().optional().or(z.literal('')),
      isPublished: z.boolean().optional(),
    })
    .strict(),
});

const queryExercisesSchema = z.object({
  query: z
    .object({
      search: z.string().trim().max(100).optional(),
      query: z.string().trim().max(100).optional(),
      q: z.string().trim().max(100).optional(),
      movementPattern: z.enum(MovementPatterns).optional(),
      equipmentRequired: z.enum(EquipmentTypes).optional(),
      equipment: z.string().trim().optional(),
      primaryMuscle: z.string().trim().optional(),
      muscle: z.string().trim().optional(),
      skillLevel: z.enum(SkillLevels).optional(),
      laterality: z.enum(LateralityTypes).optional(),
      exerciseType: z.enum(ExerciseTypes).optional(),
      mechanics: z.enum(MechanicsTypes).optional(),
      force: z.enum(ForceTypes).optional(),
      limit: z.coerce.number().int().min(1).max(500).default(50),
      page: z.coerce.number().int().min(1).default(1),
    })
    .transform((data) => {
      const rawEquip = data.equipmentRequired || (data.equipment ? data.equipment.toUpperCase() : undefined);
      const normalizedEquip = rawEquip ? normalizeEquipment(rawEquip) : undefined;
      return {
        ...data,
        search: data.search || data.query || data.q || undefined,
        equipmentRequired: normalizedEquip,
        primaryMuscle: data.primaryMuscle || data.muscle || undefined,
      };
    })
    .refine(
      (data) => !data || !data.equipmentRequired || EquipmentTypes.includes(data.equipmentRequired),
      { message: 'Invalid equipment filter', path: ['equipment'] }
    )
    .optional(),
});

const smartSearchExercisesSchema = z.object({
  query: z
    .object({
      q: z.string().trim().max(120).optional(),
      search: z.string().trim().max(120).optional(),
      limit: z.coerce.number().int().min(1).max(30).optional(),
      primaryMuscle: z.string().trim().optional(),
      equipmentRequired: z.enum(EquipmentTypes).optional(),
      equipment: z.string().trim().optional(),
      skillLevel: z.enum(SkillLevels).optional(),
      movementPattern: z.enum(MovementPatterns).optional(),
      exerciseType: z.enum(ExerciseTypes).optional(),
      mechanics: z.enum(MechanicsTypes).optional(),
      force: z.enum(ForceTypes).optional(),
    })
    .optional()
    .default({}),
  body: z
    .object({
      query: z.string().trim().max(120).optional(),
      q: z.string().trim().max(120).optional(),
      limit: z.coerce.number().int().min(1).max(30).optional(),
      primaryMuscle: z.string().trim().optional(),
      equipmentRequired: z.enum(EquipmentTypes).optional(),
      equipment: z.string().trim().optional(),
      skillLevel: z.enum(SkillLevels).optional(),
      movementPattern: z.enum(MovementPatterns).optional(),
      exerciseType: z.enum(ExerciseTypes).optional(),
      mechanics: z.enum(MechanicsTypes).optional(),
      force: z.enum(ForceTypes).optional(),
    })
    .optional()
    .default({}),
});

const discoverExerciseSchema = z.object({
  query: z
    .object({
      q: z.string().trim().max(120).optional(),
    })
    .optional()
    .default({}),
  body: z
    .object({
      query: z.string().trim().max(120).optional(),
      name: z.string().trim().max(120).optional(),
    })
    .optional()
    .default({}),
});

const bulkImportExercisesSchema = z.object({
  body: z.object({
    exercises: z.array(z.record(z.string(), z.unknown())).min(1, 'At least one exercise row is required').max(1000),
  }),
});

const exerciseIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid exercise ID format'),
  }),
});

const createSubstitutionSchema = z.object({
  body: z
    .object({
      targetExerciseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid target exercise ID'),
      equivalenceType: z.enum(EquivalenceTypes),
      rationale: z.string().trim().min(5).max(300),
    })
    .strict(),
});

const submitExerciseRequestSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Exercise name is required').max(120),
    howItIsDone: z.string().trim().min(5, 'Describe how the exercise is performed').max(2000),
    targetMuscle: z.string().trim().min(2, 'Target muscle is required').max(120),
    machineImageUrl: z
      .string()
      .trim()
      .min(5, 'Machine or equipment photo is required')
      .max(2000000)
      .refine(
        (val) => /^https?:\/\//i.test(val) || /^data:image\/[a-zA-Z0-9+.-]+(?:;[^;,]+)*;base64,/i.test(val),
        'Machine photo must be a valid http(s) URL or base64 image'
      ),
  }),
});

module.exports = {
  createExerciseSchema,
  updateExerciseSchema,
  queryExercisesSchema,
  exerciseIdParamSchema,
  createSubstitutionSchema,
  smartSearchExercisesSchema,
  discoverExerciseSchema,
  bulkImportExercisesSchema,
  submitExerciseRequestSchema,
};
