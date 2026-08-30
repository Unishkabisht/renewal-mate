const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/asyncHandler');
const {
  createSubscription,
  deleteSubscription,
  listSubscriptions,
  updateSubscription
} = require('../services/subscriptionService');

const router = express.Router();

router.use(requireAuth);

router.get('/', asyncHandler(async (req, res) => {
  res.json({ subscriptions: await listSubscriptions(req.user.id) });
}));

router.post('/', asyncHandler(async (req, res) => {
  const subscription = await createSubscription(req.user, req.body);
  res.status(201).json({ subscription });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const subscription = await updateSubscription(req.user, req.params.id, req.body);
  res.json({ subscription });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  res.json(await deleteSubscription(req.user.id, req.params.id));
}));

module.exports = router;
