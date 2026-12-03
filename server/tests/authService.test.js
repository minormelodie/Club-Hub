// server/tests/authService.test.js
// Uses a fake in-memory repository, so no database is needed.
const { createAuthService } = require('../src/services/authService');

function makeFakeRepo() {
  const users = [];
  return {
    findByEmail: async (email) => users.find((u) => u.email === email) || null,
    create: async ({ email, passwordHash, name }) => {
      const user = { id: users.length + 1, email, password_hash: passwordHash, name };
      users.push(user);
      return { id: user.id, email, name };
    },
  };
}

describe('authService', () => {
  let service;

  beforeEach(() => {
    service = createAuthService(makeFakeRepo(), 'test-secret');
  });

  const newUser = { email: 'Sam@Example.com', password: 'password123', name: 'Sam' };

  test('registers a user, lowercases the email, and returns a token', async () => {
    const result = await service.register(newUser);
    expect(result.user.email).toBe('sam@example.com');
    expect(result.token).toBeTruthy();
  });

  test('rejects a password shorter than 8 characters', async () => {
    await expect(service.register({ ...newUser, password: 'short' })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects a duplicate email', async () => {
    await service.register(newUser);
    await expect(service.register(newUser)).rejects.toMatchObject({ status: 409 });
  });

  test('logs in with the correct password', async () => {
    await service.register(newUser);
    const result = await service.login({ email: 'sam@example.com', password: 'password123' });
    expect(result.user.name).toBe('Sam');
    expect(result.token).toBeTruthy();
  });

  test('rejects a wrong password', async () => {
    await service.register(newUser);
    await expect(service.login({ email: 'sam@example.com', password: 'wrongpassword' })).rejects.toThrow(
      'Invalid email or password'
    );
  });
});