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

    // Unfinished tasks assigned to this user, across all their clubs.
    async listMyTasks(userId) {
      return taskRepo.listIncompleteByAssignee(userId);
    },

    // Assignees can update their own tasks; officers can update any task in
    // their club. Everyone else is turned away.
    async setCompleted({ taskId, userId, completed }) {
      if (typeof completed !== 'boolean') throw new AppError('completed must be true or false', 400);

      const task = await taskRepo.findById(taskId);
      if (!task) throw new AppError('Task not found', 404);

      const membership = await membershipRepo.findMembership(task.club_id, userId);
      if (!membership) throw new AppError('Task not found', 404);
      if (task.assignee_id !== userId && membership.role !== 'officer') {
        throw new AppError('Only the assignee or an officer can update this task', 403);
      }

      return taskRepo.setCompleted(taskId, completed);
    },
  };
}

module.exports = { createTaskService };