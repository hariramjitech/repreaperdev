const { z } = require('zod');
const { SetTypes } = require('../models/workoutSession.model');
const { GUARDRAIL_CONSTANTS } = require('../constants/ranks.constants');

const workoutSetInputSchema = z.object({
  setId: z.string().trim().optional(),
  id: z.string().trim().optional(),
  exerciseId: z.string().min(1, 'Invalid exercise ID'),
  exerciseName: z.string().trim().min(1).max(100),
  setNumber: z.number().int().min(1).max(GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE),
  setType: z.preprocess((val) => (val === 'DROP' ? 'DROPSET' : val), z.enum(SetTypes)).optional(),
  type: z.string().optional(),
  weightKg: z
    .number()
    .min(0, 'Weight cannot be negative')
    .max(GUARDRAIL_CONSTANTS.MAX_WEIGHT_KG, `Impossible load: exceeds ${GUARDRAIL_CONSTANTS.MAX_WEIGHT_KG}kg`),
  repsCompleted: z
    .number()
    .int()
    .min(0, 'Reps cannot be negative')
    .max(GUARDRAIL_CONSTANTS.MAX_REPS_PER_SET, `Impossible reps: exceeds ${GUARDRAIL_CONSTANTS.MAX_REPS_PER_SET}`)
    .optional(),
  reps: z
    .number()
    .int()
    .min(0, 'Reps cannot be negative')
    .max(GUARDRAIL_CONSTANTS.MAX_REPS_PER_SET, `Impossible reps: exceeds ${GUARDRAIL_CONSTANTS.MAX_REPS_PER_SET}`)
    .optional(),
  rpe: z.number().min(1).max(10).nullable().optional(),
  rir: z.number().min(0).max(10).nullable().optional(),
  isCompleted: z.boolean().default(true),
  completedAt: z.union([z.string(), z.date()]).nullable().optional(),
  laterality: z.enum(['BILATERAL', 'UNILATERAL']).optional(),
  sidesMultiplier: z.union([z.literal(1), z.literal(2)]).optional(),
});

const startWorkoutSchema = z.object({
  body: z
    .object({
      routineId: z.string().trim().nullable().optional(),
      routineDayNumber: z.number().int().min(1).max(7).nullable().optional(),
      title: z.string().trim().min(1, 'Workout title is required').max(80),
      notes: z.string().trim().max(1000).optional().default(''),
      intensityNumber: z.number().min(0.5).max(2.0).optional(),
      idempotencyKey: z.string().trim().max(100).optional(),
      timezone: z.string().trim().max(80).optional(),
      replaceActive: z.boolean().optional(),
    })
    .passthrough(),
});

const syncSetsSchema = z.object({
  body: z
    .object({
      expectedRevision: z.number().int().min(1),
      sets: z.array(workoutSetInputSchema),
      title: z.string().trim().min(1).max(80).optional(),
      notes: z.string().trim().max(1000).optional(),
    })
    .passthrough(),
});

const completeWorkoutSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(1).max(80).nullable().optional(),
      endedAt: z
        .string()
        .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid endedAt timestamp')
        .nullable()
        .optional(),
      durationSeconds: z.number().int().min(0).max(86400).nullable().optional(),
      totalRestSeconds: z.number().int().min(0).max(86400).nullable().optional(),
      perceivedRpe: z.number().min(1).max(10).nullable().optional(),
      effortMultiplier: z.number().min(0.5).max(2.0).nullable().optional(),
      intensityNumber: z.number().min(0.5).max(2.0).nullable().optional(),
      effortRating: z.number().nullable().optional(),
      totalVolumeKg: z.number().nullable().optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
      idempotencyKey: z.string().trim().max(100).nullable().optional(),
      timezone: z.string().trim().max(80).nullable().optional(),
      sets: z.array(workoutSetInputSchema).optional(),
    })
    .passthrough()
    .optional()
    .default({}),
});

const updateWorkoutSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(1, 'Workout title cannot be empty').max(80).optional(),
      notes: z.string().trim().max(1000).optional(),
      perceivedRpe: z.number().min(1).max(10).nullable().optional(),
      durationSeconds: z.number().int().min(0).max(86400).optional(),
      sets: z.array(workoutSetInputSchema).optional(),
    })
    .strict(),
});

const workoutIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid workout ID format'),
  }),
});

module.exports = {
  workoutSetInputSchema,
  startWorkoutSchema,
  syncSetsSchema,
  completeWorkoutSchema,
  updateWorkoutSchema,
  workoutIdParamSchema,
};
