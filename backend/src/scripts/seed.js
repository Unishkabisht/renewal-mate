const { signup } = require('../services/authService');
const { createSubscription } = require('../services/subscriptionService');
const { writeDb } = require('../store/jsonStore');
const { formatDateOnly } = require('../utils/dates');

async function seed() {
  writeDb({ users: [], subscriptions: [], reminders: [] });

  const { user, token } = await signup({
    name: 'Demo User',
    email: 'demo@renewalmate.app',
    password: 'password123'
  });

  const samples = [
    {
      serviceName: 'Netflix',
      amount: 649,
      currency: 'INR',
      billingCycle: 'monthly',
      nextRenewalDate: nextDate(2),
      category: 'Entertainment'
    },
    {
      serviceName: 'Canva Pro',
      amount: 499,
      currency: 'INR',
      billingCycle: 'monthly',
      nextRenewalDate: nextDate(6),
      category: 'Productivity'
    },
    {
      serviceName: 'Spotify Student',
      amount: 59,
      currency: 'INR',
      billingCycle: 'monthly',
      nextRenewalDate: nextDate(14),
      category: 'Entertainment'
    }
  ];

  for (const sample of samples) {
    createSubscription(user, sample);
  }

  console.log('Seeded demo account');
  console.log('Email: demo@renewalmate.app');
  console.log('Password: password123');
  console.log(`Token: ${token}`);
}

function nextDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatDateOnly(date);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
