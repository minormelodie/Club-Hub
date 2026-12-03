// server/src/repositories/membershipRepository.js
// Repository pattern: all SQL for joining clubs and managing members.
const pool = require('../db/pool');

async function findMembership(clubId, userId) {
  const { rows } = await pool.query(
    'SELECT club_id, user_id, role FROM memberships WHERE club_id = $1 AND user_id = $2',
    [clubId, userId]
  );
  return rows[0] || null;
}

async function setJoinCode(clubId, code) {
  await pool.query('UPDATE clubs SET join_code = $1 WHERE id = $2', [code, clubId]);
}

async function findClubByJoinCode(code) {
  const { rows } = await pool.query('SELECT id, name FROM clubs WHERE join_code = $1', [code]);
  return rows[0] || null;
}

async function addMember(clubId, userId) {
  await pool.query("INSERT INTO memberships (club_id, user_id, role) VALUES ($1, $2, 'member')", [
    clubId,
    userId,
  ]);
}

async function listMembers(clubId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, m.role, m.joined_at
       FROM memberships m
       JOIN users u ON u.id = m.user_id
      WHERE m.club_id = $1
      ORDER BY m.joined_at`,
    [clubId]
  );
  return rows;
}

async function removeMember(clubId, userId) {
  await pool.query('DELETE FROM memberships WHERE club_id = $1 AND user_id = $2', [clubId, userId]);
}

module.exports = { findMembership, setJoinCode, findClubByJoinCode, addMember, listMembers, removeMember };