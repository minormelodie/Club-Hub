// server/src/repositories/commentRepository.js
// Repository pattern: all SQL for comments lives here.
const pool = require('../db/pool');

async function create({ eventId, taskId, body, authorId }) {
  const { rows } = await pool.query(
    `INSERT INTO comments (event_id, task_id, body, author_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [eventId, taskId, body, authorId]
  );
  return rows[0];
}

// One thread's comments, oldest first, with the author's name.
// taskId null means "comments on the event itself". IS NOT DISTINCT FROM
// treats NULL as a value that can match, which a plain = would not.
async function list(eventId, taskId) {
  const { rows } = await pool.query(
    `SELECT c.*, u.name AS author_name
       FROM comments c
       JOIN users u ON u.id = c.author_id
      WHERE c.event_id = $1 AND c.task_id IS NOT DISTINCT FROM $2::integer
      ORDER BY c.created_at ASC, c.id ASC`,
    [eventId, taskId]
  );
  return rows;
}

// One comment, plus the club it belongs to (found through its event).
async function findById(commentId) {
  const { rows } = await pool.query(
    `SELECT c.*, e.club_id
       FROM comments c
       JOIN events e ON e.id = c.event_id
      WHERE c.id = $1`,
    [commentId]
  );
  return rows[0] || null;
}

async function remove(commentId) {
  await pool.query('DELETE FROM comments WHERE id = $1', [commentId]);
}

module.exports = { create, list, findById, remove };