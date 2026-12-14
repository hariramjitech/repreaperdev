const { z } = require('zod');
const { EquipmentTypes, SkillLevels } = require('../models/exercise.model');
const { PrimaryGoals } = require('../models/profile.model');
const { AiRoutineSplitTypes } = require('../models/workoutRoutine.model');
const { ROUTINE_TARGET_MUSCLES } = require('../constants/routine.constants');

const generateAiRoutineSchema = z.object({
  body: z.object({
    goal: z.enum(PrimaryGoals).optional(),
    daysPerWeek: z.number().int().min(2).max(6).optional(),
    splitType: z.enum(AiRoutineSplitTypes).optional(),
    equipment: z.array(z.enum(EquipmentTypes)).max(EquipmentTypes.length).optional(),
    experience: z.enum(SkillLevels).optional(),
    targetMuscles: z.array(z.enum(ROUTINE_TARGET_MUSCLES)).max(ROUTINE_TARGET_MUSCLES.length).optional(),
  }).strict().optional(),
});

const coachSchema = z.object({
  body: z.object({
    message: z.string().trim().min(1, 'A question or message is required for the Reaper AI Coach').max(2000),
  }),
});

const analyzeWorkoutSchema = z.object({
  body: z
    .object({
      workoutId: z.string().trim().regex(/^[0-9a-fA-F]{24}$/, 'Invalid workoutId').optional(),
      forceRefresh: z.boolean().optional(),
      session: z
        .object({
          _id: z.string().optional(),
          id: z.string().optional(),
          title: z.string().max(120).optional(),
          name: z.string().max(120).optional(),
          totalVolumeKg: z.number().min(0).max(1000000).optional(),
          totalSetsCount: z.number().int().min(0).max(1000).optional(),
          totalCompletedSets: z.number().int().min(0).max(1000).optional(),
          durationSeconds: z.number().min(0).max(86400).optional(),
          perceivedRpe: z.number().min(1).max(10).nullable().optional(),
          avgRpe: z.number().min(1).max(10).nullable().optional(),
          effortMultiplier: z.number().min(0.5).max(5).optional(),
          intensityNumber: z.number().min(0.5).max(5).optional(),
          exercises: z.array(z.unknown()).max(100).optional(),
          completionResult: z.record(z.string(), z.unknown()).nullable().optional(),
        })
        .passthrough()
        .optional(),
    })
    .refine((body) => Boolean(body.session || body.workoutId), {
      message: 'Session payload or workoutId is required for workout analysis',
    }),
});

module.exports = { generateAiRoutineSchema, coachSchema, analyzeWorkoutSchema };
