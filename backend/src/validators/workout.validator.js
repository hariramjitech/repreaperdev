const { z } = require('zod');
const { SetTypes } = require('../models/workoutSession.model');
const { GUARDRAIL_CONSTANTS } = require('../constants/ranks.constants');

const workoutSetInputSchema = z.object({
  setId: z.string().trim().min(1, 'Set ID is required'),
  exerciseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid exercise ID'),
  exerciseName: z.string().trim().min(1).max(100),
  setNumber: z.number().int().min(1).max(GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE),
  setType: z.enum(SetTypes).default('WORKING'),
  weightKg: z
    .number()
    .min(0, 'Weight cannot be negative')
    .max(GUARDRAIL_CONSTANTS.MAX_WEIGHT_KG, `Impossible load: exceeds ${GUARDRAIL_CONSTANTS.MAX_WEIGHT_KG}kg`),
  repsCompleted: z
    .number()
    .int()
    .min(0, 'Reps cannot be negative')
    .max(GUARDRAIL_CONSTANTS.MAX_REPS_PER_SET, `Impossible reps: exceeds ${GUARDRAIL_CONSTANTS.MAX_REPS_PER_SET}`),
  rpe: z.number().min(1).max(10).nullable().optional(),
  rir: z.number().min(0).max(10).nullable().optional(),
  isCompleted: z.boolean().default(true),
  completedAt: z.string().datetime().optional(),
});

const startWorkoutSchema = z.object({
  body: z
    .object({
      routineId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid routine ID').optional(),
      title: z.string().trim().min(1, 'Workout title is required').max(80),
      notes: z.string().trim().max(1000).optional().default(''),
      idempotencyKey: z.string().trim().max(100).optional(),
    })
    .strict(),
});

const syncSetsSchema = z.object({
  body: z
    .object({
      sets: z.array(workoutSetInputSchema),
    })
    .strict(),
});

const completeWorkoutSchema = z.object({
  body: z
    .object({
      endedAt: z.string().datetime().optional(),
      durationSeconds: z.number().int().min(0).max(86400).optional(),
      perceivedRpe: z.number().min(1).max(10).optional(),
      notes: z.string().trim().max(1000).optional(),
      idempotencyKey: z.string().trim().max(100).optional(),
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
  workoutIdParamSchema,
};
