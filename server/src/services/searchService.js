// server/src/services/searchService.js
// Business rules for search. The repository is passed in so tests can use a fake.
const { AppError } = require('../errors');

function createSearchService(searchRepo) {
  return {
    async search({ userId, q }) {
      if (typeof q !== 'string') throw new AppError('A search term is required', 400);

      const term = q.trim();
      if (term.length < 2) throw new AppError('Search term must be at least 2 characters', 400);
      if (term.length > 100) throw new AppError('Search term must be 100 characters or fewer', 400);

      // In a LIKE pattern, % means "anything" and _ means "any one character".
      // Putting a backslash in front of them (and of backslashes themselves)
      // makes them match as ordinary characters, so searching "50%" looks
      // for the text "50%" instead of matching everything.
      const escaped = term.replace(/[\\%_]/g, '\\$&');
      return searchRepo.search(userId, `%${escaped}%`);
    },
  };
}

module.exports = { createSearchService };