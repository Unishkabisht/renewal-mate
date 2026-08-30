const express = require('express');
const { query } = require('../db');
const { ApiError } = require('../utils/apiError');
const { rollSubscriptionForward } = require('../services/subscriptionService');
const { asyncHandler } = require('../middleware/asyncHandler');

const router = express.Router();

router.post('/:id/keep', asyncHandler(async (req, res) => {
  const reminderRows = await query('SELECT * FROM reminders WHERE id = ?', [req.params.id]);
  const reminder = reminderRows[0];
  if (!reminder) throw new ApiError(404, 'Reminder not found');

  const subscriptionRows = await query('SELECT * FROM subscriptions WHERE id = ?', [reminder.subscriptionId]);
  const subscription = subscriptionRows[0];
  if (!subscription) throw new ApiError(404, 'Subscription not found');

  await query('UPDATE reminders SET userAction = "kept" WHERE id = ?', [reminder.id]);
  
  reminder.userAction = 'kept';
  // Note: the original code set actionTakenAt on the object but the schema doesn't have it, 
  // so we just return the object for the response.

  await rollSubscriptionForward(subscription);

  res.json({ reminder, subscription });
}));

router.post('/:id/cancel', asyncHandler(async (req, res) => {
  const reminderRows = await query('SELECT * FROM reminders WHERE id = ?', [req.params.id]);
  const reminder = reminderRows[0];
  if (!reminder) throw new ApiError(404, 'Reminder not found');

  const subscriptionRows = await query('SELECT * FROM subscriptions WHERE id = ?', [reminder.subscriptionId]);
  const subscription = subscriptionRows[0];
  if (!subscription) throw new ApiError(404, 'Subscription not found');

  await query('UPDATE reminders SET userAction = "cancelled" WHERE id = ?', [reminder.id]);
  
  const updatedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  await query('UPDATE subscriptions SET status = "cancelled", updatedAt = ? WHERE id = ?', [updatedAt, subscription.id]);

  await query('DELETE FROM reminders WHERE subscriptionId = ? AND sentAt IS NULL AND userAction = "pending" AND id != ?', [subscription.id, reminder.id]);

  reminder.userAction = 'cancelled';
  subscription.status = 'cancelled';

  res.json({ reminder, subscription });
}));

module.exports = router;
