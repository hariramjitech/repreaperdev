const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const notificationController = require('../controllers/notification.controller');

const router = express.Router();

router.use(requireApiAuth, authenticateAndSyncUser);

// GET /api/v1/notifications — Get athlete inbox
router.get('/', notificationController.getNotifications);

// POST /api/v1/notifications/read-all — Mark all as read
router.post('/read-all', notificationController.markAllAsRead);

// PATCH /api/v1/notifications/:id/read — Mark single as read
router.patch('/:id/read', notificationController.markAsRead);

module.exports = router;
