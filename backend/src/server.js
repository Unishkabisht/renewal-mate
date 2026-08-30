const { createApp } = require('./app');
const { port } = require('./config');
const { startReminderScheduler } = require('./services/reminderScheduler');

const app = createApp();

app.listen(port, () => {
  console.log(`RenewalMate API listening on http://localhost:${port}`);
});

startReminderScheduler();
