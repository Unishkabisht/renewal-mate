const { randomUUID } = require('crypto');
const { query } = require('../db');
const { ApiError } = require('../utils/apiError');
const { addCycle, daysUntil, formatDateOnly, parseDateOnly, startOfToday } = require('../utils/dates');
const { scheduleRemindersForSubscription } = require('./reminderService');

const allowedCycles = ['weekly', 'monthly', 'yearly', 'custom'];

function validatePayload(payload, { partial = false } = {}) {
  const errors = {};
  const output = {};

  if (!partial || payload.serviceName !== undefined) {
    output.serviceName = String(payload.serviceName || '').trim();
    if (!output.serviceName) errors.serviceName = 'Service name is required';
  }

  if (!partial || payload.amount !== undefined) {
    output.amount = Number(payload.amount);
    if (!Number.isFinite(output.amount) || output.amount <= 0) errors.amount = 'Amount must be greater than 0';
  }

  if (!partial || payload.currency !== undefined) {
    output.currency = String(payload.currency || 'INR').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(output.currency)) errors.currency = 'Currency must be a 3-letter code';
  }

  if (!partial || payload.billingCycle !== undefined) {
    output.billingCycle = String(payload.billingCycle || '').trim().toLowerCase();
    if (!allowedCycles.includes(output.billingCycle)) errors.billingCycle = 'Billing cycle must be weekly, monthly, yearly, or custom';
  }

  if (!partial || payload.customCycleDays !== undefined) {
    output.customCycleDays = payload.customCycleDays === null || payload.customCycleDays === undefined
      ? null
      : Number(payload.customCycleDays);
  }

  if (output.billingCycle === 'custom' || payload.billingCycle === 'custom') {
    if (!Number.isInteger(output.customCycleDays) || output.customCycleDays <= 0) {
      errors.customCycleDays = 'Custom cycle days must be a positive integer';
    }
  }

  if (!partial || payload.nextRenewalDate !== undefined) {
    const renewalDate = parseDateOnly(payload.nextRenewalDate);
    if (!renewalDate) {
      errors.nextRenewalDate = 'Next renewal date must be a valid date';
    } else if (renewalDate < startOfToday()) {
      errors.nextRenewalDate = 'Next renewal date cannot be in the past';
    } else {
      output.nextRenewalDate = formatDateOnly(renewalDate);
    }
  }

  if (!partial || payload.category !== undefined) {
    output.category = payload.category ? String(payload.category).trim() : null;
  }

  if (!partial || payload.status !== undefined) {
    output.status = payload.status ? String(payload.status).trim().toLowerCase() : 'active';
    if (!['active', 'cancelled'].includes(output.status)) errors.status = 'Status must be active or cancelled';
  }

  if (Object.keys(errors).length) {
    throw new ApiError(400, 'Validation failed', errors);
  }

  return output;
}

async function listSubscriptions(userId) {
  const subscriptions = await query('SELECT * FROM subscriptions WHERE userId = ?', [userId]);
  // Re-format dates from JS Date objects to YYYY-MM-DD
  subscriptions.forEach(sub => {
    if (sub.nextRenewalDate instanceof Date) {
      sub.nextRenewalDate = formatDateOnly(sub.nextRenewalDate);
    }
    sub.duplicateWarning = Boolean(sub.duplicateWarning);
  });
  return subscriptions.sort((a, b) => daysUntil(a.nextRenewalDate) - daysUntil(b.nextRenewalDate));
}

async function createSubscription(user, payload) {
  const data = validatePayload(payload);
  
  const activeCountRows = await query('SELECT COUNT(*) as count FROM subscriptions WHERE userId = ? AND status = "active"', [user.id]);
  const activeCount = activeCountRows[0].count;

  if (user.tier === 'free' && data.status === 'active' && activeCount >= 5) {
    throw new ApiError(402, 'Free tier supports up to 5 active subscriptions. Upgrade for unlimited tracking.');
  }

  const duplicateRows = await query('SELECT id FROM subscriptions WHERE userId = ? AND status = "active" AND LOWER(serviceName) = ?', [user.id, data.serviceName.toLowerCase()]);
  const duplicate = duplicateRows.length > 0;

  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const subscription = {
    id: randomUUID(),
    userId: user.id,
    serviceName: data.serviceName,
    amount: data.amount,
    currency: data.currency,
    billingCycle: data.billingCycle,
    customCycleDays: data.billingCycle === 'custom' ? data.customCycleDays : null,
    nextRenewalDate: data.nextRenewalDate,
    category: data.category,
    status: data.status,
    duplicateWarning: duplicate,
    createdAt: now,
    updatedAt: now
  };

  await query(
    `INSERT INTO subscriptions (id, userId, serviceName, amount, currency, billingCycle, customCycleDays, nextRenewalDate, category, status, duplicateWarning, createdAt, updatedAt) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [subscription.id, subscription.userId, subscription.serviceName, subscription.amount, subscription.currency, subscription.billingCycle, subscription.customCycleDays, subscription.nextRenewalDate, subscription.category, subscription.status, subscription.duplicateWarning, subscription.createdAt, subscription.updatedAt]
  );

  if (subscription.status === 'active') {
    await scheduleRemindersForSubscription(subscription);
  }

  return subscription;
}

async function updateSubscription(user, subscriptionId, payload) {
  const data = validatePayload(payload, { partial: true });

  const rows = await query('SELECT * FROM subscriptions WHERE id = ? AND userId = ?', [subscriptionId, user.id]);
  const subscription = rows[0];
  
  if (!subscription) throw new ApiError(404, 'Subscription not found');

  if (subscription.nextRenewalDate instanceof Date) {
    subscription.nextRenewalDate = formatDateOnly(subscription.nextRenewalDate);
  }

  const nextStatus = data.status || subscription.status;
  
  const activeCountRows = await query('SELECT COUNT(*) as count FROM subscriptions WHERE userId = ? AND id != ? AND status = "active"', [user.id, subscriptionId]);
  const activeCount = activeCountRows[0].count;

  if (user.tier === 'free' && nextStatus === 'active' && activeCount >= 5) {
    throw new ApiError(402, 'Free tier supports up to 5 active subscriptions. Upgrade for unlimited tracking.');
  }

  const updatedSubscription = { ...subscription, ...data, updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') };

  if (updatedSubscription.billingCycle !== 'custom') {
    updatedSubscription.customCycleDays = null;
  }

  // Build the dynamic UPDATE query
  const updates = [];
  const params = [];
  
  for (const key of ['serviceName', 'amount', 'currency', 'billingCycle', 'customCycleDays', 'nextRenewalDate', 'category', 'status', 'updatedAt']) {
    updates.push(`${key} = ?`);
    params.push(updatedSubscription[key]);
  }
  
  params.push(subscriptionId, user.id);
  
  await query(`UPDATE subscriptions SET ${updates.join(', ')} WHERE id = ? AND userId = ?`, params);

  // Reminders logic
  await query('DELETE FROM reminders WHERE subscriptionId = ? AND sentAt IS NULL AND userAction = "pending"', [subscriptionId]);

  if (updatedSubscription.status === 'active') {
    await scheduleRemindersForSubscription(updatedSubscription);
  }

  return updatedSubscription;
}

async function deleteSubscription(userId, subscriptionId) {
  // Reminders will automatically be deleted due to ON DELETE CASCADE
  const result = await query('DELETE FROM subscriptions WHERE id = ? AND userId = ?', [subscriptionId, userId]);
  
  if (result.affectedRows === 0) {
    throw new ApiError(404, 'Subscription not found');
  }

  return { deleted: true, id: subscriptionId };
}

async function rollSubscriptionForward(subscription) {
  const today = startOfToday();
  let nextDate = parseDateOnly(subscription.nextRenewalDate instanceof Date ? formatDateOnly(subscription.nextRenewalDate) : subscription.nextRenewalDate);

  do {
    nextDate = addCycle(nextDate, subscription.billingCycle, subscription.customCycleDays);
  } while (nextDate < today);

  subscription.nextRenewalDate = formatDateOnly(nextDate);
  subscription.updatedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  
  await query('UPDATE subscriptions SET nextRenewalDate = ?, updatedAt = ? WHERE id = ?', 
    [subscription.nextRenewalDate, subscription.updatedAt, subscription.id]);
    
  await scheduleRemindersForSubscription(subscription);
  return subscription;
}

module.exports = {
  createSubscription,
  deleteSubscription,
  listSubscriptions,
  rollSubscriptionForward,
  updateSubscription
};
