// server/src/errors.js
// An error that carries an HTTP status code, so routes can send the right response.
class AppError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

module.exports = { AppError };