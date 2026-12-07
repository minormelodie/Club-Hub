// server/src/notifications/logObserver.js
// A second observer for "task.dueSoon", to show that several observers can
// react to the same event. It leaves a trace in the server logs.
function logReminderObserver(payload) {
  console.log(`Due-soon reminder triggered for task ${payload.taskId} (user ${payload.assignee.id})`);
}

module.exports = { logReminderObserver };