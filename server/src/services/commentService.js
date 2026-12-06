// server/src/services/commentService.js
// Business rules for comments on events and tasks. All repositories are
// passed in so tests can use fakes.
const { AppError } = require('../errors');

function createCommentService(commentRepo, eventRepo, taskRepo, membershipRepo) {
  // Non-members get "not found" so we don't reveal which clubs exist.
  async function requireMember(clubId, userId) {
    const membership = await membershipRepo.findMembership(clubId, userId);
    if (!membership) throw new AppError('Club not found', 404);
    return membership;
  }

  // The event must exist inside this club.
  async function requireEvent(clubId, eventId) {
    if (!(await eventRepo.findById(clubId, eventId))) throw new AppError('Event not found', 404);
  }

  // A task comment only works if the task belongs to this event.
  async function requireTaskOnEvent(eventId, taskId) {
    const task = await taskRepo.findById(taskId);
    if (!task || task.event_id !== eventId) throw new AppError('Task not found', 404);
  }

  return {
    // taskId is optional: leave it out to comment on the event itself.
    async addComment({ clubId, eventId, userId, body, taskId }) {
      await requireMember(clubId, userId);
      await requireEvent(clubId, eventId);

      const cleanTaskId = taskId === undefined || taskId === null ? null : taskId;
      if (cleanTaskId !== null) {
        if (!Number.isInteger(cleanTaskId) || cleanTaskId < 1) throw new AppError('Invalid task id', 400);
        await requireTaskOnEvent(eventId, cleanTaskId);
      }

      if (typeof body !== 'string' || !body.trim()) throw new AppError('Comment cannot be empty', 400);
      if (body.trim().length > 1000) throw new AppError('Comment must be 1000 characters or fewer', 400);

      return commentRepo.create({ eventId, taskId: cleanTaskId, body: body.trim(), authorId: userId });
    },

    async listComments({ clubId, eventId, userId, taskId = null }) {
      await requireMember(clubId, userId);
      await requireEvent(clubId, eventId);
      if (taskId !== null) await requireTaskOnEvent(eventId, taskId);
      return commentRepo.list(eventId, taskId);
    },

    // The author can delete their own comment; officers can delete any.
    async deleteComment({ clubId, eventId, commentId, userId }) {
      const membership = await requireMember(clubId, userId);

      const comment = await commentRepo.findById(commentId);
      // Must belong to this event in this club, so ids from other clubs
      // can't be used to delete things.
      if (!comment || comment.event_id !== eventId || comment.club_id !== clubId) {
        throw new AppError('Comment not found', 404);
      }

      if (comment.author_id !== userId && membership.role !== 'officer') {
        throw new AppError('Only the author or an officer can delete this comment', 403);
      }

      await commentRepo.remove(commentId);
    },
  };
}

module.exports = { createCommentService };