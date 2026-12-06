// server/src/repositories/taskRepository.js
// Repository pattern: all SQL for tasks lives here.
const pool = require('../db/pool');

async function create({ eventId, title, assigneeId, dueDate, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO tasks (event_id, title, assignee_id, due_date, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [eventId, title, assigneeId, dueDate, createdBy]
  );
  return rows[0];
}

// An event's tasks, earliest due date first, with the assignee's name.
async function listByEvent(eventId) {
  const { rows } = await pool.query(
    `SELECT t.*, u.name AS assignee_name
       FROM tasks t
       JOIN users u ON u.id = t.assignee_id
      WHERE t.event_id = $1
      ORDER BY t.due_date ASC, t.id ASC`,
    [eventId]
  );
  return rows;
}

// One task, plus the club it belongs to (found through its event).
async function findById(taskId) {
  const { rows } = await pool.query(
    `SELECT t.*, e.club_id
       FROM tasks t
       JOIN events e ON e.id = t.event_id
      WHERE t.id = $1`,
    [taskId]
  );
  return rows[0] || null;
}

async function setCompleted(taskId, completed) {
  const { rows } = await pool.query('UPDATE tasks SET completed = $1 WHERE id = $2 RETURNING *', [
    completed,
    taskId,
  ]);
  return rows[0];
}

// A user's unfinished tasks across all their clubs, earliest due date first.
// Joining memberships hides tasks from clubs the user has since left.
async function listIncompleteByAssignee(userId) {
  const { rows } = await pool.query(
    `SELECT t.id, t.title, t.due_date, t.event_id,
            e.title AS event_title, e.club_id, c.name AS club_name
       FROM tasks t
       JOIN events e ON e.id = t.event_id
       JOIN clubs c ON c.id = e.club_id
       JOIN memberships m ON m.club_id = c.id AND m.user_id = t.assignee_id
      WHERE t.assignee_id = $1 AND t.completed = FALSE
      ORDER BY t.due_date ASC, t.id ASC`,
    [userId]
  );
  return rows;
}

module.exports = { create, listByEvent, findById, setCompleted, listIncompleteByAssignee };