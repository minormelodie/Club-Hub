// server/tests/integration/helpers.js
// Shared tools for the integration tests. These tests send real HTTP
// requests to the real app and use a real PostgreSQL database, so a feature
// that works with fake repositories in the unit tests is also proven to work
// with the real SQL, routes, and login checks.
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const pool = require('../../src/db/pool');
const app = require('../../src/app');

const api = request(app);
const PASSWORD = 'password123';

// These tests empty every table before each test. Running them against the
// development database would delete real data, so refuse to run unless
// TEST_DATABASE_URL names a database with "test" in its name.
function assertTestDatabase() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Add it to server/.env (see .env.example) and make sure that database exists.'
    );
  }

  let name;
  try {
    name = new URL(url).pathname.slice(1);
  } catch {
    throw new Error('TEST_DATABASE_URL is not a valid database URL.');
  }
  if (!/test/i.test(name)) {
    throw new Error(`Refusing to run: database "${name}" does not look like a test database (its name must contain "test").`);
  }
  if (process.env.DATABASE_URL !== url) {
    throw new Error('The app is not using TEST_DATABASE_URL. Check tests/setupEnv.js.');
  }
}

// Creates the tables if they are missing. schema.sql is safe to run repeatedly.
async function setupDatabase() {
  assertTestDatabase();
  const schema = fs.readFileSync(path.join(__dirname, '../../src/db/schema.sql'), 'utf8');
  await pool.query(schema);
}

// Empties every table so each test starts from a clean slate.
async function resetData() {
  assertTestDatabase();
  await pool.query(
    'TRUNCATE users, clubs, memberships, events, tasks, attachments, comments RESTART IDENTITY CASCADE'
  );
}

// Closes the connection pool so Jest can exit.
async function closeDatabase() {
  await pool.end();
}

const inHours = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
const inDays = (days) => inHours(days * 24);

// Registers a user through the real API, like a person signing up.
async function signUp(name) {
  const email = `${name.toLowerCase()}@example.com`;
  const res = await api.post('/api/auth/register').send({ name, email, password: PASSWORD });
  if (res.status !== 201) throw new Error(`signUp helper failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { id: res.body.user.id, name, email, password: PASSWORD, token: res.body.token };
}

// Sends requests as a logged-in user: as(olivia).get('/api/clubs')
function as(user) {
  const withToken = (req) => req.set('Authorization', `Bearer ${user.token}`);
  return {
    get: (url) => withToken(api.get(url)),
    post: (url, body = {}) => withToken(api.post(url)).send(body),
    put: (url, body = {}) => withToken(api.put(url)).send(body),
    patch: (url, body = {}) => withToken(api.patch(url)).send(body),
    delete: (url) => withToken(api.delete(url)),
  };
}

// A club with an officer (Olivia) and a member (Mia), plus an outsider
// (Omar) who belongs to no club.
async function setupClub() {
  const officer = await signUp('Olivia');
  const member = await signUp('Mia');
  const outsider = await signUp('Omar');

  const created = await as(officer).post('/api/clubs', { name: 'Chess Club', description: 'Weekly games' });
  const club = created.body;
  const code = await as(officer).post(`/api/clubs/${club.id}/join-code`);
  await as(member).post('/api/clubs/join', { code: code.body.joinCode });

  return { officer, member, outsider, club };
}

async function createEvent(user, clubId, overrides = {}) {
  const res = await as(user).post(`/api/clubs/${clubId}/events`, {
    title: 'Game Night',
    eventDate: inDays(7),
    location: 'Student Center',
    ...overrides,
  });
  if (res.status !== 201) throw new Error(`createEvent helper failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

async function createTask(user, clubId, eventId, assigneeId, overrides = {}) {
  const res = await as(user).post(`/api/clubs/${clubId}/events/${eventId}/tasks`, {
    title: 'Book the venue',
    assigneeId,
    dueDate: inDays(3),
    ...overrides,
  });
  if (res.status !== 201) throw new Error(`createTask helper failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

// setupClub plus one upcoming event.
async function setupEvent() {
  const ctx = await setupClub();
  const event = await createEvent(ctx.officer, ctx.club.id);
  return { ...ctx, event };
}

module.exports = {
  api,
  as,
  pool,
  signUp,
  setupClub,
  setupEvent,
  createEvent,
  createTask,
  inHours,
  inDays,
  setupDatabase,
  resetData,
  closeDatabase,
};