// server/src/jobs/reminderJob.js
// Runs the reminder service now and then every 15 minutes while the server is awake.
function startReminderJob(reminderService, intervalMs = 15 * 60 * 1000) {
  async function run() {
    try {
      const result = await reminderService.sendDueSoonReminders();
      if (result.sent || result.failed) console.log('Reminder run:', result);
    } catch (err) {
      console.error('Reminder run failed:', err);
    }
  }

  run(); // once right away, for example when a sleeping server wakes up
  const timer = setInterval(run, intervalMs);
  timer.unref(); // the timer alone never keeps the process alive
  return () => clearInterval(timer);
}

module.exports = { startReminderJob };