const express = require('express');
const { z } = require('zod');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const notificationController = require('../controllers/notification.controller');

const notificationIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid notification ID format'),
  }),
});

const router = express.Router();

router.use(requireApiAuth, authenticateAndSyncUser);

// GET /api/v1/notifications — Get athlete inbox
router.get('/', notificationController.getNotifications);

// POST /api/v1/notifications/read-all — Mark all as read
router.post('/read-all', notificationController.markAllAsRead);

// PATCH /api/v1/notifications/:id/read — Mark single as read
router.patch('/:id/read', validate(notificationIdParamSchema), notificationController.markAsRead);

module.exports = router;
