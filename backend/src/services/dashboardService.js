const { query } = require('../db');
const { daysUntil, formatDateOnly } = require('../utils/dates');
const { normalizeMonthlyAmount, roundMoney } = require('../utils/money');

async function getDashboard(userId) {
  const subscriptions = await query('SELECT * FROM subscriptions WHERE userId = ?', [userId]);

  // Format dates back to string if they are Date objects
  subscriptions.forEach(sub => {
    if (sub.nextRenewalDate instanceof Date) {
      sub.nextRenewalDate = formatDateOnly(sub.nextRenewalDate);
    }
  });

  const active = subscriptions.filter((subscription) => subscription.status === 'active');
  const monthlySpend = roundMoney(active.reduce((sum, item) => sum + normalizeMonthlyAmount(item), 0));
  const yearlySpend = roundMoney(monthlySpend * 12);

  const upcomingRenewals = [...active]
    .sort((a, b) => daysUntil(a.nextRenewalDate) - daysUntil(b.nextRenewalDate))
    .slice(0, 10)
    .map((subscription) => ({
      ...subscription,
      daysUntilRenewal: daysUntil(subscription.nextRenewalDate)
    }));

  const categoryTotals = active.reduce((totals, subscription) => {
    const category = subscription.category || 'Uncategorized';
    totals[category] = roundMoney((totals[category] || 0) + normalizeMonthlyAmount(subscription));
    return totals;
  }, {});

  const categoryBreakdown = Object.entries(categoryTotals)
    .map(([category, monthlyTotal]) => ({ category, monthlyTotal }))
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal);

  return {
    totals: {
      activeSubscriptions: active.length,
      cancelledSubscriptions: subscriptions.length - active.length,
      monthlySpend,
      yearlySpend
    },
    upcomingRenewals,
    categoryBreakdown
  };
}

module.exports = { getDashboard };
