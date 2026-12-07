const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { UserRoles } = require('../constants/roles.constants');
const {
  signatureSchema,
  uploadSchema,
  deleteMediaSchema,
} = require('../validators/media.validator');
const mediaController = require('../controllers/media.controller');

const router = express.Router();

router.use(requireApiAuth, authenticateAndSyncUser, requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN));

// GET /api/v1/media/status — verify Cloudinary connection & live storage/credits usage
router.get('/status', mediaController.getMediaStatus);

// POST /api/v1/media/signature — generate signed upload parameters for direct upload
router.post('/signature', validate(signatureSchema), mediaController.createUploadSignature);

// POST /api/v1/media/upload — upload URL/base64 media to Cloudinary and optionally attach to an exercise
router.post('/upload', validate(uploadSchema), mediaController.uploadMedia);

// DELETE /api/v1/media — remove an asset from Cloudinary by publicId
router.delete('/', validate(deleteMediaSchema), mediaController.deleteMedia);

module.exports = router;
