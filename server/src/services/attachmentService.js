// server/src/services/attachmentService.js
// Business rules for links and notes on events. All repositories are
// passed in so tests can use fakes.
const { AppError } = require('../errors');

function createAttachmentService(attachmentRepo, eventRepo, membershipRepo) {
  // Non-members get "not found" so we don't reveal which clubs exist.
  async function requireMember(clubId, userId) {
    const membership = await membershipRepo.findMembership(clubId, userId);
    if (!membership) throw new AppError('Club not found', 404);
    return membership;
  }

  // The event must exist inside this club, so a link can't be attached to
  // an event from a different club.
  async function requireEvent(clubId, eventId) {
    if (!(await eventRepo.findById(clubId, eventId))) throw new AppError('Event not found', 404);
  }

  // Only web links (http or https) are accepted. Other kinds, like
  // "javascript:" links, could run code when someone clicks them.
  function cleanUrl(value) {
    if (typeof value !== 'string' || !value.trim()) throw new AppError('A link is required', 400);
    if (value.trim().length > 2000) throw new AppError('Link must be 2000 characters or fewer', 400);

    let parsed;
    try {
      parsed = new URL(value.trim());
    } catch {
      throw new AppError('That does not look like a valid link', 400);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new AppError('Links must start with http:// or https://', 400);
    }
    return parsed.href;
  }

  return {
    async addAttachment({ clubId, eventId, userId, title, url, note }) {
      await requireMember(clubId, userId);
      await requireEvent(clubId, eventId);

      if (typeof title !== 'string' || !title.trim()) throw new AppError('A title is required', 400);
      if (title.trim().length > 100) throw new AppError('Title must be 100 characters or fewer', 400);

      const cleanNote = typeof note === 'string' ? note.trim() : '';
      if (cleanNote.length > 500) throw new AppError('Note must be 500 characters or fewer', 400);

      return attachmentRepo.create({
        eventId,
        title: title.trim(),
        url: cleanUrl(url),
        note: cleanNote,
        createdBy: userId,
      });
    },

    async listAttachments({ clubId, eventId, userId }) {
      await requireMember(clubId, userId);
      await requireEvent(clubId, eventId);
      return attachmentRepo.listByEvent(eventId);
    },

    // The person who added a link, or an officer, can remove it.
    async deleteAttachment({ clubId, eventId, attachmentId, userId }) {
      const membership = await requireMember(clubId, userId);

      const attachment = await attachmentRepo.findById(attachmentId);
      // Must belong to this event in this club, so ids from other clubs
      // can't be used to delete things.
      if (!attachment || attachment.event_id !== eventId || attachment.club_id !== clubId) {
        throw new AppError('Link not found', 404);
      }

      if (attachment.created_by !== userId && membership.role !== 'officer') {
        throw new AppError('Only the person who added this or an officer can remove it', 403);
      }

      await attachmentRepo.remove(attachmentId);
    },
  };
}

module.exports = { createAttachmentService };