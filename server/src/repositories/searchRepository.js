// server/src/repositories/searchRepository.js
// Repository pattern: the SQL for searching events and tasks.
const pool = require('../db/pool');

// Joining memberships on the user's id is what keeps results inside the
// user's own clubs: other clubs' rows never match the join.
// ESCAPE '\\' makes a backslash in the pattern mean "treat the next
// character as plain text" (see the service, which adds those).
async function search(userId, pattern) {
  const events = await pool.query(
    `SELECT e.id, e.club_id, e.title, e.event_date, e.location, e.archived, c.name AS club_name
       FROM events e
       JOIN clubs c ON c.id = e.club_id
       JOIN memberships m ON m.club_id = e.club_id AND m.user_id = $1
      WHERE e.title ILIKE $2 ESCAPE '\\'
         OR e.location ILIKE $2 ESCAPE '\\'
         OR e.description ILIKE $2 ESCAPE '\\'
      ORDER BY e.event_date DESC
      LIMIT 50`,
    [userId, pattern]
  );

  const tasks = await pool.query(
    `SELECT t.id, t.title, t.due_date, t.completed, t.event_id,
            e.club_id, e.title AS event_title, c.name AS club_name
       FROM tasks t
       JOIN events e ON e.id = t.event_id
       JOIN clubs c ON c.id = e.club_id
       JOIN memberships m ON m.club_id = e.club_id AND m.user_id = $1
      WHERE t.title ILIKE $2 ESCAPE '\\'
      ORDER BY t.due_date DESC
      LIMIT 50`,
    [userId, pattern]
  );

  return { events: events.rows, tasks: tasks.rows };
}

module.exports = { search };