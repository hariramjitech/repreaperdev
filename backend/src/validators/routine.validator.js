const { z } = require('zod');
const { SplitTypes } = require('../models/workoutRoutine.model');
const { EquipmentTypes } = require('../models/exercise.model');

const routineExerciseSchema = z.object({
  exerciseId: z.string().min(1, 'Invalid exercise ID'),
  exerciseName: z.string().trim().min(1).max(100),
  orderIndex: z.number().int().min(0).default(0),
  targetSets: z.number().int().min(1).max(12).default(3),
  targetRepsMin: z.number().int().min(1).max(100).default(8),
  targetRepsMax: z.number().int().min(1).max(100).default(12),
  targetRpe: z.number().min(1).max(10).optional().default(8),
  restSeconds: z.number().int().min(15).max(600).default(90),
  notes: z.string().max(300).optional().default(''),
});

const routineDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(7).default(1),
  dayName: z.string().trim().min(1).max(60).default('Day 1'),
  targetMuscleGroups: z.array(z.string().trim()).default([]),
  isRestDay: z.boolean().default(false),
  exercises: z.array(routineExerciseSchema).default([]),
});

const createRoutineSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
      description: z.string().trim().max(500).optional().default(''),
      splitType: z.enum(SplitTypes).default('CUSTOM'),
      daysPerWeek: z.number().int().min(1).max(7).default(4),
      schedule: z.array(routineDaySchema).optional(),
      exercises: z.array(routineExerciseSchema).optional(),
      estimatedDurationMinutes: z.number().optional(),
    })
    .passthrough(),
});

const updateRoutineSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      description: z.string().trim().max(500).optional(),
      splitType: z.enum(SplitTypes).optional(),
      daysPerWeek: z.number().int().min(1).max(7).optional(),
      schedule: z.array(routineDaySchema).optional(),
      isArchived: z.boolean().optional(),
    })
    .strict(),
});

const routineIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid routine ID format'),
  }),
});

const generateRoutineSchema = z.object({
  body: z
    .object({
      splitType: z.enum(SplitTypes).optional(),
      daysPerWeek: z.number().int().min(2).max(6).optional(),
      primaryGoal: z.enum(['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'HEALTH']).optional(),
      equipment: z.array(z.enum(EquipmentTypes)).max(EquipmentTypes.length).optional(),
    })
    .strict()
    .optional(),
});

const adminRoutineTemplateBody = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(''),
  splitType: z.enum(SplitTypes),
  daysPerWeek: z.number().int().min(1).max(7),
  schedule: z.array(routineDaySchema).min(1).max(7),
  intensityNumber: z.number().min(0.5).max(5.0).optional().default(1.0),
}).strict();

const createAdminRoutineTemplateSchema = z.object({
  body: adminRoutineTemplateBody,
});

const updateAdminRoutineTemplateSchema = z.object({
  params: z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
  body: adminRoutineTemplateBody,
});

const adminRoutineTemplateIdParamSchema = z.object({
  params: z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
});

module.exports = {
  createRoutineSchema,
  updateRoutineSchema,
  routineIdParamSchema,
  generateRoutineSchema,
  createAdminRoutineTemplateSchema,
  updateAdminRoutineTemplateSchema,
  adminRoutineTemplateIdParamSchema,
};
