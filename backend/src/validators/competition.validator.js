const { z } = require('zod');
const { ScoringModes, CompetitionStatuses } = require('../models/competition.model');
const { safeHttpUrl } = require('../utils/urlValidator');

const createCompetitionSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
      description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
      scoringMode: z.enum(ScoringModes),
      targetExerciseIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).default([]),
      startAt: z.string().datetime({ offset: true }),
      endAt: z.string().datetime({ offset: true }),
      registrationDeadline: z.string().datetime({ offset: true }).optional(),
      participantLimit: z.number().int().min(2).max(10000).default(500),
      isPrivate: z.boolean().default(false),
      passcode: z.string().trim().min(4).max(30).optional(),
      rules: z.array(z.string().trim()).default([]),
      bannerImageUrl: safeHttpUrl('Banner image must be a valid http(s) URL').optional(),
      gymAffiliation: z.string().trim().max(100).optional(),
    })
    .strict()
    .refine((data) => new Date(data.startAt) < new Date(data.endAt), {
      message: 'startAt must be before endAt',
      path: ['endAt'],
    })
    .refine((data) => !data.registrationDeadline || new Date(data.registrationDeadline) <= new Date(data.endAt), {
      message: 'registrationDeadline must be before or equal to endAt',
      path: ['registrationDeadline'],
    })
    .transform((data) => ({
      ...data,
      registrationDeadline: data.registrationDeadline || data.endAt,
    })),
});

const submitEntrySchema = z.object({
  body: z
    .object({
      workoutSessionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid workout ID'),
      proofVideoUrl: safeHttpUrl('Proof video must be a valid http(s) URL').optional(),
      proofNotes: z.string().trim().max(500).optional().default(''),
    })
    .strict(),
});

const reviewSubmissionSchema = z.object({
  body: z
    .object({
      status: z.enum(['APPROVED', 'REJECTED']),
      reviewNotes: z.string().trim().max(500).optional().default(''),
    })
    .strict(),
});

const competitionIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid competition ID format'),
  }),
});

const joinCompetitionSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid competition ID format'),
  }),
  body: z
    .object({
      passcode: z.string().trim().min(1).max(60).optional(),
    })
    .strict()
    .optional(),
});

const submissionIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid competition ID format'),
    submissionId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid submission ID format'),
  }),
});

module.exports = {
  createCompetitionSchema,
  submitEntrySchema,
  reviewSubmissionSchema,
  competitionIdParamSchema,
  joinCompetitionSchema,
  submissionIdParamSchema,
};
