// server/src/services/authService.js
// Business logic for accounts. The repository is passed in (dependency
// injection) so the service can be tested without a real database.
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { AppError } = require('../errors');

function createAuthService(userRepo, jwtSecret) {
  function signToken(user) {
    return jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: '7d' });
  }

  return {
    async register({ email, password, name }) {
      if (!email || !email.includes('@')) throw new AppError('A valid email is required', 400);
      if (!password || password.length < 8) throw new AppError('Password must be at least 8 characters', 400);
      if (!name || !name.trim()) throw new AppError('Name is required', 400);

      const normalizedEmail = email.trim().toLowerCase();
      if (await userRepo.findByEmail(normalizedEmail)) {
        throw new AppError('An account with that email already exists', 409);
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await userRepo.create({ email: normalizedEmail, passwordHash, name: name.trim() });
      return { user, token: signToken(user) };
    },

    async login({ email, password }) {
      const user = email ? await userRepo.findByEmail(email.trim().toLowerCase()) : null;
      const matches = user && password && (await bcrypt.compare(password, user.password_hash));
      if (!matches) throw new AppError('Invalid email or password', 401);

      const safeUser = { id: user.id, email: user.email, name: user.name };
      return { user: safeUser, token: signToken(user) };
    },
  };
}

module.exports = { createAuthService };