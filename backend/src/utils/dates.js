function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function parseDateOnly(value) {
  if (!value || typeof value !== 'string') return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateOnly(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addCycle(date, cycle, customCycleDays) {
  const next = new Date(date);

  if (cycle === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (cycle === 'monthly') {
    next.setMonth(next.getMonth() + 1);
  } else if (cycle === 'yearly') {
    next.setFullYear(next.getFullYear() + 1);
  } else if (cycle === 'custom') {
    next.setDate(next.getDate() + Number(customCycleDays));
  }

  return next;
}

function daysUntil(dateValue) {
  const target = parseDateOnly(dateValue);
  if (!target) return null;
  const diff = target.getTime() - startOfToday().getTime();
  return Math.ceil(diff / 86400000);
}

module.exports = {
  addCycle,
  addDays,
  daysUntil,
  formatDateOnly,
  parseDateOnly,
  startOfToday
};
