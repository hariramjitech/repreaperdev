const express = require('express');
const { verifyWebhook } = require('@clerk/express/webhooks');
const config = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { cascadeDeleteByClerkId } = require('../services/userDeletion.service');

const router = express.Router();

/**
 * Clerk webhook handler.
 * Mounted before express.json() so raw body signature verification succeeds.
 */
router.post(
  '/clerk',
  express.raw({ type: 'application/json' }),
  asyncHandler(async (req, res) => {
    const secrets = [
      config.CLERK_WEBHOOK_SIGNING_SECRET,
      config.ADMIN_CLERK_WEBHOOK_SIGNING_SECRET,
    ].filter(Boolean);
    if (secrets.length === 0) {
      throw ApiError.serviceUnavailable('Clerk webhook signing secret is not configured.');
    }

    let evt = null;
    for (const signingSecret of secrets) {
      try {
        evt = await verifyWebhook(req, { signingSecret });
        break;
      } catch {
        // Try next configured signing secret (athlete vs admin Clerk app)
      }
    }
    if (!evt) {
      throw ApiError.badRequest('Invalid Clerk webhook signature.');
    }

    if (evt?.type === 'user.deleted') {
      const result = await cascadeDeleteByClerkId(evt.data?.id);
      return res.json({ received: true, type: evt.type, ...result });
    }

    return res.json({ received: true, type: evt?.type || 'unknown' });
  })
);

router.use((req, _res, next) => {
  next(ApiError.notFound(`Webhook route ${req.method} ${req.originalUrl} not found`));
});

module.exports = router;
