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
    if (!config.CLERK_WEBHOOK_SIGNING_SECRET) {
      throw ApiError.serviceUnavailable('Clerk webhook signing secret is not configured.');
    }

    let evt;
    try {
      evt = await verifyWebhook(req, {
        signingSecret: config.CLERK_WEBHOOK_SIGNING_SECRET,
      });
    } catch (err) {
      throw ApiError.badRequest(`Invalid Clerk webhook signature: ${err.message}`);
    }

    if (evt?.type === 'user.deleted') {
      const result = await cascadeDeleteByClerkId(evt.data?.id);
      return res.json({ received: true, type: evt.type, ...result });
    }

    return res.json({ received: true, type: evt?.type || 'unknown' });
  })
);

module.exports = router;
