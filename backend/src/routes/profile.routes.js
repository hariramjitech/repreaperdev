const express = require('express');
const { requireApiAuth, authenticateAndSyncUser } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  updateProfileSchema,
  onboardingSchema,
  userIdParamSchema,
} = require('../validators/profile.validator');
const profileController = require('../controllers/profile.controller');

const router = express.Router();

// ───────────── Public Route ─────────────

// GET /api/v1/profile/ranks — 7 Reaper Ranks reference data (no auth required)
router.get(
  '/ranks',
  (_req, res, next) => {
    res.set('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
    next();
  },
  profileController.getReaperRanks
);

// ───────────── Protected Routes ─────────────

// GET /api/v1/profile/me — Own profile with rank enrichment
router.get(
  '/me',
  requireApiAuth,
  authenticateAndSyncUser,
  profileController.getMyProfile
);

// DELETE /api/v1/profile/me — Permanently delete own account and user data
router.delete(
  '/me',
  requireApiAuth,
  authenticateAndSyncUser,
  profileController.deleteMyAccount
);

// PUT /api/v1/profile — Update own profile
router.put(
  '/',
  requireApiAuth,
  authenticateAndSyncUser,
  validate(updateProfileSchema),
  profileController.updateProfile
);

// POST /api/v1/profile/onboarding — Complete onboarding wizard
router.post(
  '/onboarding',
  requireApiAuth,
  authenticateAndSyncUser,
  validate(onboardingSchema),
  profileController.completeOnboarding
);

// GET /api/v1/profile/:userId — View another athlete's public profile
router.get(
  '/:userId',
  requireApiAuth,
  authenticateAndSyncUser,
  validate(userIdParamSchema),
  profileController.getPublicProfile
);

module.exports = router;
