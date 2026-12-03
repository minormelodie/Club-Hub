// server/src/utils/parseId.js
// Turns a URL value like "12" into a number, or rejects it.
const { AppError } = require('../errors');

function parseId(value) {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id < 1) throw new AppError('Invalid id', 400);
  return id;
}

module.exports = { parseId };