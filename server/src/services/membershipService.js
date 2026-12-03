// server/src/services/membershipService.js
// Business rules for invites and members. The repository is passed in so
// tests can use a fake one.
const crypto = require('crypto');
const { AppError } = require('../errors');

function createMembershipService(repo) {
  // Looks up the caller's membership and makes sure they are an officer.
  // Non-members get "not found" so we don't reveal which clubs exist.
  async function requireOfficer(clubId, userId) {
    const membership = await repo.findMembership(clubId, userId);
    if (!membership) throw new AppError('Club not found', 404);
    if (membership.role !== 'officer') throw new AppError('Only officers can do that', 403);
  }

  return {
    async generateJoinCode({ clubId, userId }) {
      await requireOfficer(clubId, userId);
      // 8 random characters (like 9F3A7C21). The UNIQUE column in the
      // database is the safety net if two clubs ever got the same one.
      const joinCode = crypto.randomBytes(4).toString('hex').toUpperCase();
      await repo.setJoinCode(clubId, joinCode);
      return { joinCode };
    },

    async joinClub({ code, userId }) {
      const normalized = code ? String(code).trim().toUpperCase() : '';
      if (!normalized) throw new AppError('A join code is required', 400);

      const club = await repo.findClubByJoinCode(normalized);
      if (!club) throw new AppError('Invalid join code', 404);

      if (await repo.findMembership(club.id, userId)) {
        throw new AppError('You are already a member of this club', 409);
      }

      await repo.addMember(club.id, userId);
      return { id: club.id, name: club.name, role: 'member' };
    },

    async listMembers({ clubId, userId }) {
      await requireOfficer(clubId, userId);
      return repo.listMembers(clubId);
    },

    async removeMember({ clubId, userId, targetUserId }) {
      await requireOfficer(clubId, userId);

      const target = await repo.findMembership(clubId, targetUserId);
      if (!target) throw new AppError('Member not found', 404);
      if (target.role === 'officer') throw new AppError('Officers cannot be removed', 400);

      await repo.removeMember(clubId, targetUserId);
    },
  };
}

module.exports = { createMembershipService };