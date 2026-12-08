const { z } = require('zod');

const folderSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-zA-Z0-9/_-]+$/, 'Folder must contain only alphanumeric, _, -, or / characters')
  .optional();

const publicIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .regex(/^[a-zA-Z0-9/_-]+$/, 'publicId must contain only alphanumeric, _, -, or / characters');

const signatureSchema = z.object({
  body: z
    .object({
      folder: folderSchema,
      publicId: publicIdSchema.optional(),
    })
    .optional()
    .default({}),
});

const uploadSchema = z.object({
  body: z.object({
    file: z
      .string()
      .trim()
      .min(1)
      .refine(
        (v) => /^https?:\/\/.+/.test(v) || /^data:(image|video)\/[a-zA-Z0-9.+-]+;base64,.+/.test(v),
        'file must be a valid http(s) URL or base64 image/video data URI'
      ),
    folder: folderSchema,
    publicId: publicIdSchema.optional(),
    resourceType: z.enum(['image', 'video']).optional(),
    exerciseId: z
      .string()
      .trim()
      .regex(/^[0-9a-fA-F]{24}$/, 'exerciseId must be a valid 24-character ObjectId')
      .optional(),
  }),
});

const deleteMediaSchema = z.object({
  body: z.object({
    publicId: publicIdSchema,
    resourceType: z.enum(['image', 'video']).optional(),
  }),
});

module.exports = {
  signatureSchema,
  uploadSchema,
  deleteMediaSchema,
};
