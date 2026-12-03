// server/src/services/eventService.js
// Business rules for events. Both repositories are passed in so tests can
// use fakes.
const { AppError } = require('../errors');

function createEventService(eventRepo, membershipRepo) {
  // Anyone in the club passes. Non-members get "not found" so we don't
  // reveal which clubs exist.
  async function requireMember(clubId, userId) {
    const membership = await membershipRepo.findMembership(clubId, userId);
    if (!membership) throw new AppError('Club not found', 404);
    return membership;
  }

  async function requireOfficer(clubId, userId) {
    const membership = await requireMember(clubId, userId);
    if (membership.role !== 'officer') throw new AppError('Only officers can do that', 403);
  }

  // Validates and cleans the fields an officer sends.
  function cleanFields({ title, eventDate, location, description }) {
    if (typeof title !== 'string' || !title.trim()) throw new AppError('Event title is required', 400);
    if (title.trim().length > 100) throw new AppError('Event title must be 100 characters or fewer', 400);
    if (typeof eventDate !== 'string' || !eventDate) throw new AppError('Event date is required', 400);

    const date = new Date(eventDate);
    if (Number.isNaN(date.getTime())) throw new AppError('Event date is not a valid date', 400);

    return {
      title: title.trim(),
      eventDate: date.toISOString(),
      location: typeof location === 'string' ? location.trim() : '',
      description: typeof description === 'string' ? description.trim() : '',
    };
  }

  return {
    async createEvent({ clubId, userId, title, eventDate, location, description }) {
      await requireOfficer(clubId, userId);
      const fields = cleanFields({ title, eventDate, location, description });
      return eventRepo.create({ clubId, ...fields, createdBy: userId });
    },

    async listUpcoming({ clubId, userId }) {
      await requireMember(clubId, userId);
      return eventRepo.listUpcoming(clubId);
    },

    // Replaces the event's fields, so the edit form sends all of them.
    async updateEvent({ clubId, userId, eventId, title, eventDate, location, description }) {
      await requireOfficer(clubId, userId);
      if (!(await eventRepo.findById(clubId, eventId))) throw new AppError('Event not found', 404);
      return eventRepo.update(eventId, cleanFields({ title, eventDate, location, description }));
    },

    async deleteEvent({ clubId, userId, eventId }) {
      await requireOfficer(clubId, userId);
      if (!(await eventRepo.findById(clubId, eventId))) throw new AppError('Event not found', 404);
      await eventRepo.remove(eventId);
    },
  };
}

module.exports = { createEventService };