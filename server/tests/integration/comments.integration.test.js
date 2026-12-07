// server/tests/integration/comments.integration.test.js
const {
  as,
  setupEvent,
  createEvent,
  createTask,
  setupDatabase,
  resetData,
  closeDatabase,
} = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

const base = (club, event) => `/api/clubs/${club.id}/events/${event.id}/comments`;

describe('posting and reading comments', () => {
  test('event comments and task comments are separate threads', async () => {
    const { officer, member, club, event } = await setupEvent();
    const task = await createTask(officer, club.id, event.id, member.id);

    await as(member).post(base(club, event), { body: 'Can we move this to Saturday?' });
    await as(officer).post(base(club, event), { body: 'Flyers are due Friday', taskId: task.id });

    const eventThread = await as(officer).get(base(club, event));
    const taskThread = await as(officer).get(`${base(club, event)}?taskId=${task.id}`);
    expect(eventThread.body.map((c) => c.body)).toEqual(['Can we move this to Saturday?']);
    expect(eventThread.body[0].author_name).toBe('Mia');
    expect(taskThread.body.map((c) => c.body)).toEqual(['Flyers are due Friday']);
  });

  test('comments are listed oldest first', async () => {
    const { officer, member, club, event } = await setupEvent();
    await as(member).post(base(club, event), { body: 'First' });
    await as(officer).post(base(club, event), { body: 'Second' });
    const list = await as(member).get(base(club, event));
    expect(list.body.map((c) => c.body)).toEqual(['First', 'Second']);
  });

  test('rejects an empty comment and one over 1000 characters', async () => {
    const { member, club, event } = await setupEvent();
    expect((await as(member).post(base(club, event), { body: '   ' })).status).toBe(400);
    expect((await as(member).post(base(club, event), { body: 'a'.repeat(1001) })).status).toBe(400);
  });

  test('rejects a task that belongs to a different event', async () => {
    const { officer, member, club, event } = await setupEvent();
    const otherEvent = await createEvent(officer, club.id, { title: 'Other event' });
    const otherTask = await createTask(officer, club.id, otherEvent.id, member.id);
    const res = await as(member).post(base(club, event), { body: 'Wrong thread', taskId: otherTask.id });
    expect(res.status).toBe(404);
  });

  test('outsiders cannot read or write comments', async () => {
    const { outsider, club, event } = await setupEvent();
    expect((await as(outsider).get(base(club, event))).status).toBe(404);
    expect((await as(outsider).post(base(club, event), { body: 'Hello' })).status).toBe(404);
  });
});

describe('deleting comments', () => {
  test('the author can delete their own comment', async () => {
    const { member, club, event } = await setupEvent();
    const comment = await as(member).post(base(club, event), { body: 'Oops' });
    const res = await as(member).delete(`${base(club, event)}/${comment.body.id}`);
    expect(res.status).toBe(204);
    expect((await as(member).get(base(club, event))).body).toEqual([]);
  });

  test('an officer can delete any comment', async () => {
    const { officer, member, club, event } = await setupEvent();
    const comment = await as(member).post(base(club, event), { body: 'Off topic' });
    const res = await as(officer).delete(`${base(club, event)}/${comment.body.id}`);
    expect(res.status).toBe(204);
  });

  test('a member cannot delete someone else\'s comment', async () => {
    const { officer, member, club, event } = await setupEvent();
    const comment = await as(officer).post(base(club, event), { body: 'Officer note' });
    const res = await as(member).delete(`${base(club, event)}/${comment.body.id}`);
    expect(res.status).toBe(403);
  });
});