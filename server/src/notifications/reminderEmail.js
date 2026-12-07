// server/src/notifications/reminderEmail.js
// Builds the reminder email and provides the observer that sends it.
const DEFAULT_TIME_ZONE = 'America/Chicago'; // change with REMINDER_TIMEZONE

function formatDue(dueDate, timeZone) {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeStyle: 'short', timeZone }).format(
    new Date(dueDate)
  );
}

// Plain-text email: no HTML, so a task title can never inject markup.
function buildReminderEmail(payload, timeZone = process.env.REMINDER_TIMEZONE || DEFAULT_TIME_ZONE) {
  const due = formatDue(payload.dueDate, timeZone);
  return {
    to: payload.assignee.email,
    subject: `Reminder: "${payload.taskTitle}" is due soon`,
    text: [
      `Hi ${payload.assignee.name},`,
      '',
      `Your task "${payload.taskTitle}" for ${payload.eventTitle} (${payload.clubName}) is due ${due}.`,
      '',
      'You can turn these reminders off in Settings.',
    ].join('\n'),
  };
}

// An observer for "task.dueSoon". If sending fails, the error passes up so
// the reminder service knows the task was not reminded and can retry.
function createReminderEmailObserver(mailer) {
  return async (payload) => mailer.send(buildReminderEmail(payload));
}

module.exports = { buildReminderEmail, createReminderEmailObserver };