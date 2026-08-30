function normalizeMonthlyAmount(subscription) {
  const amount = Number(subscription.amount || 0);

  if (subscription.billingCycle === 'weekly') return amount * 52 / 12;
  if (subscription.billingCycle === 'yearly') return amount / 12;
  if (subscription.billingCycle === 'custom') {
    return amount * (365 / Number(subscription.customCycleDays || 30)) / 12;
  }

  return amount;
}

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

module.exports = { normalizeMonthlyAmount, roundMoney };
