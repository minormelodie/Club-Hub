// server/src/repositories/reminderRepository.js
// Repository pattern: the SQL behind due-soon reminders.
const pool = require('../db/pool');

// Unfinished tasks due within the next N hours that haven't been reminded
// yet, whose assignee is still in the club and has reminders turned on.
async function listDueSoon(windowHours) {
  const { rows } = await pool.query(
    `SELECT t.id, t.title, t.due_date,
            u.id AS user_id, u.name AS user_name, u.email AS user_email,
            e.title AS event_title, e.club_id, c.name AS club_name
       FROM tasks t
       JOIN users u ON u.id = t.assignee_id
       JOIN events e ON e.id = t.event_id
       JOIN clubs c ON c.id = e.club_id
       JOIN memberships m ON m.club_id = e.club_id AND m.user_id = t.assignee_id
      WHERE t.completed = FALSE
        AND t.reminder_sent_at IS NULL
        AND u.reminders_enabled = TRUE
        AND t.due_date > NOW()
        AND t.due_date <= NOW() + ($1::int * INTERVAL '1 hour')
      ORDER BY t.due_date ASC
      LIMIT 200`,
    [windowHours]
  );
  return rows;
}

async function markReminderSent(taskId) {
  await pool.query('UPDATE tasks SET reminder_sent_at = NOW() WHERE id = $1', [taskId]);
}

module.exports = { listDueSoon, markReminderSent };