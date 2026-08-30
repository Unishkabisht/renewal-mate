const cron = require('node-cron');
const { query } = require('../db');
const { buildReminderEmail } = require('./reminderService');
const { sendReminderEmail } = require('./emailService');
const { rollSubscriptionForward } = require('./subscriptionService');

async function processDueReminders() {
  const now = new Date();
  
  // Get pending reminders due now or in the past
  const dueReminders = await query(
    'SELECT * FROM reminders WHERE sentAt IS NULL AND userAction = "pending" AND scheduledFor <= NOW()'
  );

  for (const reminder of dueReminders) {
    const userRows = await query(
      'SELECT u.* FROM users u JOIN subscriptions s ON u.id = s.userId WHERE s.id = ?',
      [reminder.subscriptionId]
    );
    const subscriptionRows = await query('SELECT * FROM subscriptions WHERE id = ?', [reminder.subscriptionId]);

    const user = userRows[0];
    const subscription = subscriptionRows[0];

    if (!user || !subscription || subscription.status !== 'active') {
      continue;
    }

    try {
      if (subscription.nextRenewalDate instanceof Date) {
        subscription.nextRenewalDate = subscription.nextRenewalDate.toISOString().split('T')[0];
      }
      
      await sendReminderEmail(buildReminderEmail({ user, subscription, reminder }));
      
      const sentAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
      await query('UPDATE reminders SET sentAt = ? WHERE id = ?', [sentAt, reminder.id]);
    } catch (error) {
      console.error(`Failed to send reminder ${reminder.id}:`, error.message);
    }
  }

  // Roll forward expired subscriptions
  const expiredSubscriptions = await query(
    'SELECT * FROM subscriptions WHERE status = "active" AND nextRenewalDate < CURRENT_DATE()'
  );
  
  for (const subscription of expiredSubscriptions) {
    await rollSubscriptionForward(subscription);
  }
}

function startReminderScheduler() {
  cron.schedule('*/15 * * * *', () => {
    processDueReminders().catch((error) => {
      console.error('Reminder scheduler failed:', error);
    });
  });
}

module.exports = { processDueReminders, startReminderScheduler };
