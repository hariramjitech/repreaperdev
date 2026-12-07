const express = require('express');
const { requireApiAuth, authenticateAndSyncUser } = require('../middleware/auth.middleware');
const { authLimiter } = require('../middleware/rateLimit.middleware');
const validate = require('../middleware/validate.middleware');
const { updateProfileSchema, onboardingSchema } = require('../validators/auth.validator');
const authController = require('../controllers/auth.controller');

const router = express.Router();
router.use(authLimiter);

// Protected Auth Routes
router.get('/me', requireApiAuth, authenticateAndSyncUser, authController.getMe);
router.post('/sync', requireApiAuth, authenticateAndSyncUser, authController.syncUser);
router.patch('/profile', requireApiAuth, authenticateAndSyncUser, validate(updateProfileSchema), authController.updateProfile);
router.post('/onboarding', requireApiAuth, authenticateAndSyncUser, validate(onboardingSchema), authController.completeOnboarding);

module.exports = router;
