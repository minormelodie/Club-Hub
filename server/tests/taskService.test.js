// server/tests/taskService.test.js
// Uses fake in-memory repositories, so no database is needed.
const { createTaskService } = require('../src/services/taskService');

// User 10 is the officer of club 1; users 20 (member) and 10 are in the club.
// Event 5 belongs to club 1.
function makeService(existingTasks = []) {
  const memberships = [
    { club_id: 1, user_id: 10, role: 'officer' },
    { club_id: 1, user_id: 20, role: 'member' },
  ];
  const events = [{ id: 5, club_id: 1 }];

  const membershipRepo = {
    findMembership: async (clubId, userId) =>
      memberships.find((m) => m.club_id === clubId && m.user_id === userId) || null,
  };
  const eventRepo = {
    findById: async (clubId, eventId) => events.find((e) => e.id === eventId && e.club_id === clubId) || null,
  };
  const taskRepo = {
    create: jest.fn(async (task) => ({ id: 1, ...task })),
    listByEvent: jest.fn(async () => existingTasks),
  };
  return { service: createTaskService(taskRepo, eventRepo, membershipRepo), taskRepo };
}

const validTask = {
  clubId: 1,
  eventId: 5,
  userId: 10,
  title: '  Book the venue ',
  assigneeId: 20,
  dueDate: '2027-03-01T12:00:00Z',
};

describe('createTask', () => {
  test('lets an officer create a task with cleaned fields', async () => {
    const { service, taskRepo } = makeService();
    await service.createTask(validTask);
    expect(taskRepo.create).toHaveBeenCalledWith({
      eventId: 5,
      title: 'Book the venue',
      assigneeId: 20,
      dueDate: '2027-03-01T12:00:00.000Z',
      createdBy: 10,
    });
  });

  test('rejects a regular member', async () => {
    const { service, taskRepo } = makeService();
    await expect(service.createTask({ ...validTask, userId: 20 })).rejects.toMatchObject({ status: 403 });
    expect(taskRepo.create).not.toHaveBeenCalled();
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.createTask({ ...validTask, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.createTask({ ...validTask, eventId: 999 })).rejects.toMatchObject({ status: 404 });
  });

  test('rejects an empty title', async () => {
    const { service } = makeService();
    await expect(service.createTask({ ...validTask, title: '   ' })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects an assignee who is not in the club', async () => {
    const { service, taskRepo } = makeService();
    await expect(service.createTask({ ...validTask, assigneeId: 99 })).rejects.toMatchObject({ status: 400 });
    expect(taskRepo.create).not.toHaveBeenCalled();
  });

  test('rejects a missing assignee', async () => {
    const { service } = makeService();
    await expect(service.createTask({ ...validTask, assigneeId: undefined })).rejects.toMatchObject({
      status: 400,
    });
  });

  test('rejects a missing due date', async () => {
    const { service } = makeService();
    await expect(service.createTask({ ...validTask, dueDate: undefined })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects an invalid due date', async () => {
    const { service } = makeService();
    await expect(service.createTask({ ...validTask, dueDate: 'not-a-date' })).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('listTasks', () => {
  test('returns the tasks with a progress count', async () => {
    const tasks = [
      { id: 1, completed: true },
      { id: 2, completed: true },
      { id: 3, completed: false },
    ];
    const { service } = makeService(tasks);
    const result = await service.listTasks({ clubId: 1, eventId: 5, userId: 20 });
    expect(result.tasks).toHaveLength(3);
    expect(result.progress).toEqual({ completed: 2, total: 3 });
  });

  test('shows 0 of 0 for an event with no tasks', async () => {
    const { service } = makeService([]);
    const result = await service.listTasks({ clubId: 1, eventId: 5, userId: 10 });
    expect(result.progress).toEqual({ completed: 0, total: 0 });
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.listTasks({ clubId: 1, eventId: 5, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.listTasks({ clubId: 1, eventId: 999, userId: 10 })).rejects.toMatchObject({
      status: 404,
    });
  });
});