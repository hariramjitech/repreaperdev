const { z } = require('zod');
const { MovementPatterns, EquipmentTypes, SkillLevels } = require('../models/exercise.model');
const { EquivalenceTypes } = require('../models/exerciseSubstitution.model');
const { safeHttpUrl } = require('../utils/urlValidator');

const createExerciseSchema = z.object({
  body: z
    .object({
      canonicalName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
      aliases: z.array(z.string().trim()).default([]),
      movementPattern: z.enum(MovementPatterns),
      primaryMuscle: z.string().trim().min(2),
      secondaryMuscles: z.array(z.string().trim()).default([]),
      equipmentRequired: z.enum(EquipmentTypes),
      skillLevel: z.enum(SkillLevels).default('BEGINNER'),
      instructions: z.array(z.string()).default([]),
      coachingCues: z.array(z.string()).default([]),
      contraindications: z.array(z.string()).default([]),
      videoDemoUrl: safeHttpUrl('Video demo must be a valid http(s) URL').nullable().optional().or(z.literal('')),
      isPublished: z.boolean().default(true),
    })
    .strict(),
});

const updateExerciseSchema = z.object({
  body: z
    .object({
      canonicalName: z.string().trim().min(2).max(100).optional(),
      aliases: z.array(z.string().trim()).optional(),
      movementPattern: z.enum(MovementPatterns).optional(),
      primaryMuscle: z.string().trim().min(2).optional(),
      secondaryMuscles: z.array(z.string().trim()).optional(),
      equipmentRequired: z.enum(EquipmentTypes).optional(),
      skillLevel: z.enum(SkillLevels).optional(),
      instructions: z.array(z.string()).optional(),
      coachingCues: z.array(z.string()).optional(),
      contraindications: z.array(z.string()).optional(),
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
      limit: z.coerce.number().int().min(1).max(500).default(50),
      page: z.coerce.number().int().min(1).default(1),
    })
    .transform((data) => ({
      ...data,
      search: data.search || data.query || data.q || undefined,
      equipmentRequired: data.equipmentRequired || (data.equipment ? data.equipment.toUpperCase() : undefined),
      primaryMuscle: data.primaryMuscle || data.muscle || undefined,
    }))
    .optional(),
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

module.exports = {
  createExerciseSchema,
  updateExerciseSchema,
  queryExercisesSchema,
  exerciseIdParamSchema,
  createSubstitutionSchema,
};
