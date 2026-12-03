// server/src/services/clubService.js
// Business rules for clubs. The repository is passed in so tests can use a fake.
const { AppError } = require('../errors');

function createClubService(clubRepo) {
  return {
    async createClub({ name, description, ownerId }) {
      if (!name || !name.trim()) throw new AppError('Club name is required', 400);
      if (name.trim().length > 100) throw new AppError('Club name must be 100 characters or fewer', 400);

      return clubRepo.createWithOfficer({
        name: name.trim(),
        description: description ? description.trim() : '',
        ownerId,
      });
    },

    async listMyClubs(userId) {
      return clubRepo.listByUser(userId);
    },
  };
}

module.exports = { createClubService };