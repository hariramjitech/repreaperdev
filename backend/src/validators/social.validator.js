const { z } = require('zod');
const { ReportTargetTypes } = require('../models/safetyReport.model');

const createTeamSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2, 'Team name must be at least 2 characters').max(50),
      description: z.string().trim().max(300).optional().default(''),
      isPrivate: z.boolean().default(false),
      passcode: z.string().trim().min(4).max(30).optional(),
    })
    .strict(),
});

const createPostSchema = z.object({
  body: z
    .object({
      workoutSessionId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
      caption: z.string().trim().max(500).default(''),
    })
    .strict(),
});

const fileReportSchema = z.object({
  body: z
    .object({
      targetType: z.enum(ReportTargetTypes),
      targetId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid target ID'),
      reason: z.string().trim().min(3).max(100),
      details: z.string().trim().max(1000).optional().default(''),
    })
    .strict(),
});

const teamIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid team ID format'),
  }),
});

const postIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid post ID format'),
  }),
});

const userIdParamSchema = z.object({
  params: z.object({
    targetUserId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid target user ID format'),
  }),
});

module.exports = {
  createTeamSchema,
  createPostSchema,
  fileReportSchema,
  teamIdParamSchema,
  postIdParamSchema,
  userIdParamSchema,
};
