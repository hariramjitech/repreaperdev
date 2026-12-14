const { z } = require('zod');
const { SplitTypes } = require('../models/workoutRoutine.model');
const { EquipmentTypes } = require('../models/exercise.model');
const { PrimaryGoals } = require('../models/profile.model');

const routineExerciseSchema = z.object({
  exerciseId: z.preprocess(
    (val) => (val && typeof val === 'object' ? String(val._id || val.id || '') : val),
    z.string().min(1, 'Invalid exercise ID')
  ),
  exerciseName: z.string().trim().min(1).max(100),
  orderIndex: z.number().int().min(0).default(0),
  targetSets: z.number().int().min(1).max(12).default(3),
  targetRepsMin: z.number().int().min(1).max(100).default(8),
  targetRepsMax: z.number().int().min(1).max(100).default(12),
  targetRpe: z.number().min(1).max(10).nullable().optional().transform((v) => v ?? 8),
  restSeconds: z.number().int().min(15).max(600).nullable().optional().transform((v) => v ?? 90),
  notes: z.string().max(300).nullable().optional().transform((v) => v ?? ''),
});

const routineDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(7).default(1),
  dayName: z.string().trim().min(1).max(60).default('Day 1'),
  targetMuscleGroups: z
    .array(z.string().trim())
    .nullable()
    .optional()
    .transform((v) => (Array.isArray(v) ? v.filter(Boolean) : [])),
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
      isActive: z.boolean().optional().default(true),
      estimatedDurationMinutes: z.number().min(1).max(600).nullable().optional(),
      intensityNumber: z.number().min(0.5).max(5.0).optional(),
    })
    .passthrough(),
});

const updateRoutineSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    splitType: z.enum(SplitTypes).optional(),
    daysPerWeek: z.number().int().min(1).max(7).optional(),
    schedule: z.array(routineDaySchema).optional(),
    exercises: z.array(routineExerciseSchema).optional(),
    isActive: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    estimatedDurationMinutes: z.number().min(1).max(600).nullable().optional(),
    intensityNumber: z.number().min(0.5).max(5.0).optional(),
  }),
});

const toggleActiveRoutineSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid routine ID format'),
  }),
  body: z
    .object({
      isActive: z.boolean().optional(),
    })
    .optional()
    .default({}),
});

const addRoutineExerciseSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid routine ID format'),
  }),
  body: routineExerciseSchema.extend({
    dayNumber: z.number().int().min(1).max(7).optional(),
    exerciseName: z.string().trim().min(1).max(100).optional(),
  }),
});

const removeRoutineExerciseSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid routine ID format'),
    exerciseId: z.string().min(1, 'Exercise ID is required'),
  }),
  query: z
    .object({
      dayNumber: z.coerce.number().int().min(1).max(7).optional(),
    })
    .optional()
    .default({}),
});

const reorderRoutineExercisesSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid routine ID format'),
  }),
  body: z.object({
    dayNumber: z.number().int().min(1).max(7).optional(),
    exerciseIds: z.array(z.string().min(1)).min(1, 'Provide exerciseIds order'),
  }),
});

const saveRoutineFromWorkoutSchema = z.object({
  params: z.object({
    workoutId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid workout ID format'),
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      description: z.string().trim().max(500).optional(),
      splitType: z.enum(SplitTypes).optional(),
      dayName: z.string().trim().min(1).max(60).optional(),
    })
    .optional()
    .default({}),
});

const updateRoutineFromWorkoutSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid routine ID format'),
    workoutId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid workout ID format'),
  }),
  body: z
    .object({
      dayNumber: z.number().int().min(1).max(7).optional(),
      name: z.string().trim().min(2).max(80).optional(),
      description: z.string().trim().max(500).optional(),
    })
    .optional()
    .default({}),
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
      primaryGoal: z.enum(PrimaryGoals).optional(),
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
  toggleActiveRoutineSchema,
  addRoutineExerciseSchema,
  removeRoutineExerciseSchema,
  reorderRoutineExercisesSchema,
  saveRoutineFromWorkoutSchema,
  updateRoutineFromWorkoutSchema,
  generateRoutineSchema,
  createAdminRoutineTemplateSchema,
  updateAdminRoutineTemplateSchema,
  adminRoutineTemplateIdParamSchema,
};
