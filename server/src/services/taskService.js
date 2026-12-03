// server/src/services/taskService.js
// Business rules for tasks. All repositories are passed in so tests can
// use fakes.
const { AppError } = require('../errors');

function createTaskService(taskRepo, eventRepo, membershipRepo) {
  // Non-members get "not found" so we don't reveal which clubs exist.
  async function requireMember(clubId, userId) {
    const membership = await membershipRepo.findMembership(clubId, userId);
    if (!membership) throw new AppError('Club not found', 404);
    return membership;
  }

  async function requireOfficer(clubId, userId) {
    const membership = await requireMember(clubId, userId);
    if (membership.role !== 'officer') throw new AppError('Only officers can do that', 403);
  }

  // The event must exist inside this club, so a task can't be attached to
  // an event from a different club.
  async function requireEvent(clubId, eventId) {
    if (!(await eventRepo.findById(clubId, eventId))) throw new AppError('Event not found', 404);
  }

  return {
    async createTask({ clubId, eventId, userId, title, assigneeId, dueDate }) {
      await requireOfficer(clubId, userId);
      await requireEvent(clubId, eventId);

      if (typeof title !== 'string' || !title.trim()) throw new AppError('Task title is required', 400);
      if (title.trim().length > 100) throw new AppError('Task title must be 100 characters or fewer', 400);

      if (!Number.isInteger(assigneeId) || assigneeId < 1) throw new AppError('An assignee is required', 400);
      if (!(await membershipRepo.findMembership(clubId, assigneeId))) {
        throw new AppError('Assignee must be a member of this club', 400);
      }

      if (typeof dueDate !== 'string' || !dueDate) throw new AppError('Due date is required', 400);
      const due = new Date(dueDate);
      if (Number.isNaN(due.getTime())) throw new AppError('Due date is not a valid date', 400);

      return taskRepo.create({
        eventId,
        title: title.trim(),
        assigneeId,
        dueDate: due.toISOString(),
        createdBy: userId,
      });
    },

    // The tasks plus a progress count, like "3 of 5 complete".
    async listTasks({ clubId, eventId, userId }) {
      await requireMember(clubId, userId);
      await requireEvent(clubId, eventId);

      const tasks = await taskRepo.listByEvent(eventId);
      const completed = tasks.filter((task) => task.completed).length;
      return { tasks, progress: { completed, total: tasks.length } };
    },
  };
}

module.exports = { createTaskService };