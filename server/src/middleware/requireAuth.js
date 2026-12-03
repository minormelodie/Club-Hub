// server/src/middleware/requireAuth.js
// Put this before any route that needs a logged-in user.
const jwt = require('jsonwebtoken');
const { AppError } = require('../errors');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError('Login required', 401));

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    next(new AppError('Invalid or expired token', 401));
  }
}

module.exports = { requireAuth };