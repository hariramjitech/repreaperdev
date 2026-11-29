const express = require('express');
const { z } = require('zod');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const questController = require('../controllers/quest.controller');

const questIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid quest ID format'),
  }),
});

const router = express.Router();

// All quest endpoints require authentication & synced profile
router.use(requireApiAuth, authenticateAndSyncUser);

// GET /api/v1/quests/daily — Today's deterministic 3 quests
router.get('/daily', questController.getDailyQuests);

// POST /api/v1/quests/:id/claim — Claim reward
router.post('/:id/claim', validate(questIdParamSchema), questController.claimQuest);

module.exports = router;
