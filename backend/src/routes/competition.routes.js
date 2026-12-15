const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
  optionalAuthenticateUser,
  requireRole,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { competitionJoinLimiter } = require('../middleware/rateLimit.middleware');
const { UserRoles } = require('../constants/roles.constants');
const {
  createCompetitionSchema,
  submitEntrySchema,
  reviewSubmissionSchema,
  competitionIdParamSchema,
  joinCompetitionSchema,
  submissionIdParamSchema,
} = require('../validators/competition.validator');
const competitionController = require('../controllers/competition.controller');

const router = express.Router();

// ───────────── Public Endpoints ─────────────

// GET /api/v1/competitions — Browse competitions (admin can pass includePrivate=true)
router.get('/', optionalAuthenticateUser, competitionController.listCompetitions);

// GET /api/v1/competitions/:id/leaderboard — Competition leaderboard
router.get('/:id/leaderboard', validate(competitionIdParamSchema), competitionController.getCompetitionLeaderboard);

// GET /api/v1/competitions/:id — Competition details (attaches caller registration when signed in)
router.get('/:id', validate(competitionIdParamSchema), optionalAuthenticateUser, competitionController.getCompetitionById);

// ───────────── Athlete Actions (Private) ─────────────

// POST /api/v1/competitions/:id/join — Join competition
router.post(
  '/:id/join',
  requireApiAuth,
  authenticateAndSyncUser,
  competitionJoinLimiter,
  validate(joinCompetitionSchema),
  competitionController.joinCompetition
);

// POST /api/v1/competitions/:id/submit — Submit verified workout
router.post(
  '/:id/submit',
  requireApiAuth,
  authenticateAndSyncUser,
  validate(competitionIdParamSchema),
  validate(submitEntrySchema),
  competitionController.submitEntry
);

// ───────────── Organizer / Coach / Referee Actions (Private) ─────────────

// POST /api/v1/competitions — Create competition
router.post(
  '/',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.COACH, UserRoles.ORGANIZER, UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(createCompetitionSchema),
  competitionController.createCompetition
);

// GET /api/v1/competitions/:id/review-queue — View submissions queue
router.get(
  '/:id/review-queue',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.COACH, UserRoles.ORGANIZER, UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(competitionIdParamSchema),
  competitionController.getReviewQueue
);

// PATCH /api/v1/competitions/:id/submissions/:submissionId/review — Approve/reject submission
router.patch(
  '/:id/submissions/:submissionId/review',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.COACH, UserRoles.ORGANIZER, UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(submissionIdParamSchema),
  validate(reviewSubmissionSchema),
  competitionController.reviewSubmission
);

// DELETE /api/v1/competitions/:id — Delete competition (Admin / Super Admin)
router.delete(
  '/:id',
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(competitionIdParamSchema),
  competitionController.deleteCompetition
);

module.exports = router;
