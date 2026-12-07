// server/tests/integration/tasks.integration.test.js
const {
  api,
  as,
  setupEvent,
  createTask,
  inDays,
  setupDatabase,
  resetData,
  closeDatabase,
} = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

describe('creating and listing tasks', () => {
  test('an officer assigns a task to a member', async () => {
    const { officer, member, club, event } = await setupEvent();
    const res = await as(officer).post(`/api/clubs/${club.id}/events/${event.id}/tasks`, {
      title: ' Book the venue ',
      assigneeId: member.id,
      dueDate: inDays(3),
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: 'Book the venue', assignee_id: member.id, completed: false });
  });

  test('the event shows its tasks with a progress count', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id);
    const list = await as(member).get(`/api/clubs/${club.id}/events/${event.id}/tasks`);
    expect(list.status).toBe(200);
    expect(list.body.tasks).toHaveLength(1);
    expect(list.body.tasks[0].assignee_name).toBe('Mia');
    expect(list.body.progress).toEqual({ completed: 0, total: 1 });
  });

  test('rejects an assignee who is not in the club', async () => {
    const { officer, outsider, club, event } = await setupEvent();
    const res = await as(officer).post(`/api/clubs/${club.id}/events/${event.id}/tasks`, {
      title: 'Ghost task',
      assigneeId: outsider.id,
      dueDate: inDays(3),
    });
    expect(res.status).toBe(400);
  });

  test('members cannot create tasks', async () => {
    const { member, club, event } = await setupEvent();
    const res = await as(member).post(`/api/clubs/${club.id}/events/${event.id}/tasks`, {
      title: 'Sneaky task',
      assigneeId: member.id,
      dueDate: inDays(3),
    });
    expect(res.status).toBe(403);
  });

  test('rejects a missing title, a missing assignee, and a bad due date', async () => {
    const { officer, member, club, event } = await setupEvent();
    const url = `/api/clubs/${club.id}/events/${event.id}/tasks`;
    const valid = { title: 'Task', assigneeId: member.id, dueDate: inDays(3) };

    expect((await as(officer).post(url, { ...valid, title: '   ' })).status).toBe(400);
    expect((await as(officer).post(url, { ...valid, assigneeId: undefined })).status).toBe(400);
    expect((await as(officer).post(url, { ...valid, dueDate: 'not-a-date' })).status).toBe(400);
  });

  test('a task cannot be added to an event from another club', async () => {
    const { outsider, event } = await setupEvent();
    const otherClub = await as(outsider).post('/api/clubs', { name: 'Other Club' });
    const res = await as(outsider).post(`/api/clubs/${otherClub.body.id}/events/${event.id}/tasks`, {
      title: 'Sneaky task',
      assigneeId: outsider.id,
      dueDate: inDays(3),
    });
    expect(res.status).toBe(404);
  });
});

describe('completing tasks', () => {
  test('the assignee completes their task, and it leaves My tasks', async () => {
    const { officer, member, club, event } = await setupEvent();
    const task = await createTask(officer, club.id, event.id, member.id);
    expect((await as(member).get('/api/tasks/mine')).body.map((t) => t.id)).toEqual([task.id]);

    const done = await as(member).patch(`/api/tasks/${task.id}`, { completed: true });
    expect(done.status).toBe(200);
    expect(done.body.completed).toBe(true);

    expect((await as(member).get('/api/tasks/mine')).body).toEqual([]);
    const list = await as(member).get(`/api/clubs/${club.id}/events/${event.id}/tasks`);
    expect(list.body.progress).toEqual({ completed: 1, total: 1 });
  });

  test('a member cannot complete someone else\'s task', async () => {
    const { officer, member, club, event } = await setupEvent();
    const task = await createTask(officer, club.id, event.id, officer.id);
    const res = await as(member).patch(`/api/tasks/${task.id}`, { completed: true });
    expect(res.status).toBe(403);
  });

  test('an officer can complete any task', async () => {
    const { officer, member, club, event } = await setupEvent();
    const task = await createTask(officer, club.id, event.id, member.id);
    const res = await as(officer).patch(`/api/tasks/${task.id}`, { completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  test('My tasks lists only your unfinished tasks, earliest due first', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id, { title: 'Later', dueDate: inDays(5) });
    await createTask(officer, club.id, event.id, member.id, { title: 'Sooner', dueDate: inDays(2) });
    await createTask(officer, club.id, event.id, officer.id, { title: 'Officer only' });

    const mine = await as(member).get('/api/tasks/mine');
    expect(mine.body.map((t) => t.title)).toEqual(['Sooner', 'Later']);
    expect((await as(officer).get('/api/tasks/mine')).body.map((t) => t.title)).toEqual(['Officer only']);
  });

  test('rejects a completed value that is not true or false', async () => {
    const { officer, member, club, event } = await setupEvent();
    const task = await createTask(officer, club.id, event.id, member.id);
    const res = await as(member).patch(`/api/tasks/${task.id}`, { completed: 'yes' });
    expect(res.status).toBe(400);
  });

  test('reports an unknown task as not found', async () => {
    const { member } = await setupEvent();
    const res = await as(member).patch('/api/tasks/99999', { completed: true });
    expect(res.status).toBe(404);
  });

  test('outsiders cannot update a task', async () => {
    const { officer, member, outsider, club, event } = await setupEvent();
    const task = await createTask(officer, club.id, event.id, member.id);
    const res = await as(outsider).patch(`/api/tasks/${task.id}`, { completed: true });
    expect(res.status).toBe(404);
  });

  test('My tasks requires login', async () => {
    const res = await api.get('/api/tasks/mine');
    expect(res.status).toBe(401);
  });
});