const { z } = require('zod');
const { UserRoles, UserStatuses } = require('../constants/roles.constants');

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

module.exports = {
  updateUserRoleSchema,
  updateUserStatusSchema,
  manualXpAdjustSchema,
  actionReportSchema,
  userIdParamSchema,
  reportIdParamSchema,
};
