const { z } = require('zod');
const { UserRoles, UserStatuses } = require('../constants/roles.constants');
const {
  MovementPatterns,
  EquipmentTypes,
  SkillLevels,
  LateralityTypes,
  ExerciseTypes,
  MechanicsTypes,
  ForceTypes,
} = require('../models/exercise.model');

const inviteMemberSchema = z.object({
  body: z
    .object({
      email: z.string().trim().email('Valid email address is required').max(200),
      firstName: z.string().trim().max(80).optional().default(''),
      lastName: z.string().trim().max(80).optional().default(''),
      role: z.enum(Object.values(UserRoles)).default(UserRoles.ATHLETE),
    })
    .strict(),
});

const updateUserRoleSchema = z.object({
  body: z
    .object({
      role: z.enum(Object.values(UserRoles)),
      reason: z.string().trim().min(3).max(300),
    })
    .strict(),
});

const updateUserStatusSchema = z.object({
  body: z
    .object({
      status: z.enum(Object.values(UserStatuses)),
      reason: z.string().trim().min(3).max(300),
    })
    .strict(),
});

const manualXpAdjustSchema = z.object({
  body: z
    .object({
      xpDelta: z.number().int().min(-50000).max(50000),
      reason: z.string().trim().min(5, 'A clear reason is required for manual XP adjustment').max(300),
    })
    .strict(),
});

const actionReportSchema = z.object({
  body: z
    .object({
      action: z.enum(['ACTION_TAKEN', 'DISMISSED']),
      actionNotes: z.string().trim().min(3).max(500),
      takeDownPost: z.boolean().default(false),
    })
    .strict(),
});

const userIdParamSchema = z.object({
  params: z.object({
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  }),
});

const reportIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid report ID format'),
  }),
});

const deleteUserSchema = z.object({
  params: z.object({
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  }),
  body: z
    .object({
      reason: z.string().trim().min(3).max(300).optional(),
    })
    .optional()
    .default({}),
});

const listExerciseRequestsSchema = z.object({
  query: z
    .object({
      status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(25),
    })
    .optional()
    .default({}),
});

const approveExerciseRequestSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid exercise request ID format'),
  }),
  body: z
    .object({
      canonicalName: z.string().trim().min(2).max(100).optional(),
      primaryMuscle: z.string().trim().min(2).max(80).optional(),
      movementPattern: z.enum(MovementPatterns).optional(),
      equipmentRequired: z.enum(EquipmentTypes).optional(),
      skillLevel: z.enum(SkillLevels).optional(),
      laterality: z.enum(LateralityTypes).optional(),
      exerciseType: z.enum(ExerciseTypes).optional(),
      mechanics: z.enum(MechanicsTypes).optional(),
      force: z.enum(ForceTypes).optional(),
      exerciseCode: z.string().trim().min(2).max(20).optional(),
      aliases: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
      secondaryMuscles: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
      instructions: z.array(z.string().trim().min(1).max(500)).max(15).optional(),
      coachingCues: z.array(z.string().trim().min(1).max(300)).max(15).optional(),
      contraindications: z.array(z.string().trim().min(1).max(300)).max(15).optional(),
      adminNotes: z.string().trim().max(500).optional(),
    })
    .strict()
    .optional()
    .default({}),
});

const rejectExerciseRequestSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid exercise request ID format'),
  }),
  body: z
    .object({
      adminNotes: z.string().trim().max(500).optional().default(''),
    })
    .strict()
    .optional()
    .default({}),
});

module.exports = {
  inviteMemberSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  manualXpAdjustSchema,
  actionReportSchema,
  userIdParamSchema,
  reportIdParamSchema,
  deleteUserSchema,
  listExerciseRequestsSchema,
  approveExerciseRequestSchema,
  rejectExerciseRequestSchema,
};
