const { randomUUID } = require('crypto');
const { clientUrl } = require('../config');
const { addDays, formatDateOnly, parseDateOnly, startOfToday } = require('../utils/dates');
const { query } = require('../db');

async function scheduleRemindersForSubscription(subscription) {
  const renewalDate = parseDateOnly(subscription.nextRenewalDate);
  const today = startOfToday();
  const reminderDates = [addDays(renewalDate, -2), renewalDate]
    .filter((date) => date >= today)
    .map(formatDateOnly);

  const uniqueDates = [...new Set(reminderDates)];

  for (const date of uniqueDates) {
    const reminder = {
      id: randomUUID(),
      subscriptionId: subscription.id,
      type: 'email',
      scheduledFor: `${date} 09:00:00`,
      createdAt: new Date().toISOString().slice(0, 19).replace('T', ' ')
    };

    await query(
      'INSERT INTO reminders (id, subscriptionId, type, scheduledFor, createdAt) VALUES (?, ?, ?, ?, ?)',
      [reminder.id, reminder.subscriptionId, reminder.type, reminder.scheduledFor, reminder.createdAt]
    );
  }
}

function buildReminderEmail({ user, subscription, reminder }) {
  const keepUrl = `${clientUrl}/reminders/${reminder.id}/keep`;
  const cancelUrl = `${clientUrl}/reminders/${reminder.id}/cancel`;

  return {
    to: user.email,
    subject: `${subscription.serviceName} renews soon - ${subscription.currency} ${subscription.amount}`,
    text: [
      `Hi ${user.name},`,
      '',
      `${subscription.serviceName} renews on ${subscription.nextRenewalDate} for ${subscription.currency} ${subscription.amount}.`,
      `Keep it: ${keepUrl}`,
      `I am cancelling: ${cancelUrl}`,
      '',
      'RenewalMate'
    ].join('\n')
  };
}

module.exports = { buildReminderEmail, scheduleRemindersForSubscription };
