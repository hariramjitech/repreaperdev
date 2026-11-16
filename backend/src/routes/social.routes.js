const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
} = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createTeamSchema,
  createPostSchema,
  fileReportSchema,
  teamIdParamSchema,
  postIdParamSchema,
  userIdParamSchema,
} = require('../validators/social.validator');
const socialController = require('../controllers/social.controller');

const router = express.Router();

// ───────────── Public Team Browsing ─────────────
router.get('/teams', socialController.listTeams);

// ───────────── Protected Social Endpoints ─────────────
router.use(requireApiAuth, authenticateAndSyncUser);

// Feed & Posts
router.get('/feed', socialController.getSocialFeed);
router.post('/posts', validate(createPostSchema), socialController.createPost);
router.post('/posts/:id/kudos', validate(postIdParamSchema), socialController.toggleKudos);

// Teams
router.post('/teams', validate(createTeamSchema), socialController.createTeam);
router.post('/teams/:id/join', validate(teamIdParamSchema), socialController.joinTeam);
router.post('/teams/:id/leave', validate(teamIdParamSchema), socialController.leaveTeam);

// Safety & Moderation (FR-09.3)
router.post('/reports', validate(fileReportSchema), socialController.fileReport);
router.post('/blocks/:targetUserId', validate(userIdParamSchema), socialController.blockUser);
router.delete('/blocks/:targetUserId', validate(userIdParamSchema), socialController.unblockUser);

module.exports = router;
