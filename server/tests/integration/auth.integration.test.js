// server/tests/integration/auth.integration.test.js
const { api, as, pool, signUp, setupDatabase, resetData, closeDatabase } = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

const newUser = { name: 'Sam', email: 'Sam@Example.com', password: 'password123' };

describe('registration', () => {
  test('creates an account and returns a token without leaking the password', async () => {
    const res = await api.post('/api/auth/register').send(newUser);
    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: expect.any(Number), email: 'sam@example.com', name: 'Sam' });
    expect(res.body.token).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  test('stores the password hashed, not as plain text', async () => {
    await api.post('/api/auth/register').send(newUser);
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE email = $1', ['sam@example.com']);
    expect(rows[0].password_hash).not.toBe('password123');
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
  });

  test('rejects a duplicate email, ignoring letter case', async () => {
    await api.post('/api/auth/register').send(newUser);
    const res = await api.post('/api/auth/register').send({ ...newUser, email: 'SAM@example.COM' });
    expect(res.status).toBe(409);
  });

  test('rejects a short password', async () => {
    const res = await api.post('/api/auth/register').send({ ...newUser, password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/8 characters/);
  });

  test('rejects an invalid email', async () => {
    const res = await api.post('/api/auth/register').send({ ...newUser, email: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  test('rejects a missing name', async () => {
    const res = await api.post('/api/auth/register').send({ ...newUser, name: '   ' });
    expect(res.status).toBe(400);
  });
});

describe('login', () => {
  test('logs in with the right password, ignoring email letter case', async () => {
    await api.post('/api/auth/register').send(newUser);
    const res = await api.post('/api/auth/login').send({ email: 'SAM@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.name).toBe('Sam');
  });

  test('gives the same error for a wrong password and an unknown email', async () => {
    await api.post('/api/auth/register').send(newUser);
    const wrongPassword = await api.post('/api/auth/login').send({ email: 'sam@example.com', password: 'wrongpassword' });
    const unknownEmail = await api.post('/api/auth/login').send({ email: 'nobody@example.com', password: 'password123' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    // Identical messages mean attackers can't tell which emails have accounts.
    expect(wrongPassword.body.error).toBe(unknownEmail.body.error);
  });
});

describe('protected routes', () => {
  test('rejects requests with no token or a bad token', async () => {
    const noToken = await api.get('/api/auth/me');
    const badToken = await api.get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
    expect(noToken.status).toBe(401);
    expect(badToken.status).toBe(401);
  });

  test('accepts a valid token', async () => {
    const sam = await signUp('Sam');
    const res = await as(sam).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.userId).toBe(sam.id);
  });
});

describe('error handling', () => {
  test('answers malformed JSON with a 400 error', async () => {
    const res = await api.post('/api/auth/register').set('Content-Type', 'application/json').send('{"name": "Sam",');
    expect(res.status).toBe(400);
  });

  test('the health check answers without logging in', async () => {
    const res = await api.get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});