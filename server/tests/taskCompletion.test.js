// server/tests/taskCompletion.test.js
// Tests for My Tasks and marking tasks complete, using fake repositories.
const { createTaskService } = require('../src/services/taskService');

// Club 1: user 10 is the officer; users 20 and 30 are members.
// Task 7 is assigned to user 20.
function makeService() {
  const memberships = [
    { club_id: 1, user_id: 10, role: 'officer' },
    { club_id: 1, user_id: 20, role: 'member' },
    { club_id: 1, user_id: 30, role: 'member' },
  ];
  const tasks = [{ id: 7, club_id: 1, assignee_id: 20, completed: false }];

  const membershipRepo = {
    findMembership: async (clubId, userId) =>
      memberships.find((m) => m.club_id === clubId && m.user_id === userId) || null,
  };
  const taskRepo = {
    findById: async (id) => tasks.find((t) => t.id === id) || null,
    setCompleted: jest.fn(async (id, completed) => ({ id, completed })),
    listIncompleteByAssignee: jest.fn(async () => [{ id: 7, title: 'Book the venue' }]),
  };
  return { service: createTaskService(taskRepo, {}, membershipRepo), taskRepo };
}

describe('setCompleted', () => {
  test('lets the assignee complete their own task', async () => {
    const { service, taskRepo } = makeService();
    await service.setCompleted({ taskId: 7, userId: 20, completed: true });
    expect(taskRepo.setCompleted).toHaveBeenCalledWith(7, true);
  });

  test('lets the assignee mark a task not complete again', async () => {
    const { service, taskRepo } = makeService();
    await service.setCompleted({ taskId: 7, userId: 20, completed: false });
    expect(taskRepo.setCompleted).toHaveBeenCalledWith(7, false);
  });

  test('lets an officer complete someone else\'s task', async () => {
    const { service, taskRepo } = makeService();
    await service.setCompleted({ taskId: 7, userId: 10, completed: true });
    expect(taskRepo.setCompleted).toHaveBeenCalledWith(7, true);
  });

  test('rejects a different member', async () => {
    const { service, taskRepo } = makeService();
    await expect(service.setCompleted({ taskId: 7, userId: 30, completed: true })).rejects.toMatchObject({
      status: 403,
    });
    expect(taskRepo.setCompleted).not.toHaveBeenCalled();
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.setCompleted({ taskId: 7, userId: 99, completed: true })).rejects.toMatchObject({
      status: 404,
    });
  });

  test('returns not found for a task that does not exist', async () => {
    const { service } = makeService();
    await expect(service.setCompleted({ taskId: 999, userId: 10, completed: true })).rejects.toMatchObject({
      status: 404,
    });
  });

  test('rejects a completed value that is not true or false', async () => {
    const { service } = makeService();
    await expect(service.setCompleted({ taskId: 7, userId: 20, completed: 'yes' })).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('listMyTasks', () => {
  test('returns the unfinished tasks for the user', async () => {
    const { service, taskRepo } = makeService();
    const tasks = await service.listMyTasks(20);
    expect(tasks).toHaveLength(1);
    expect(taskRepo.listIncompleteByAssignee).toHaveBeenCalledWith(20);
  });
});