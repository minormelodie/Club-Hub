// server/src/index.js
require('dotenv').config(); // must be first so process.env is filled in
const app = require('./app');
const { startReminderJob } = require('./jobs/reminderJob');

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
  // Set REMINDERS_ENABLED=false to turn the timer off.
  if (process.env.REMINDERS_ENABLED !== 'false') startReminderJob(app.locals.reminderService);
});