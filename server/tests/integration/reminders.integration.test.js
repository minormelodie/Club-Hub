// server/tests/integration/reminders.integration.test.js
const {
  api,
  as,
  setupEvent,
  createTask,
  inHours,
  setupDatabase,
  resetData,
  closeDatabase,
} = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

// Reminder emails print to the console in tests, so capture the output.
let logSpy;
beforeEach(() => {
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => logSpy.mockRestore());

const runReminders = () => api.post('/api/internal/send-reminders').set('x-cron-secret', 'test-cron-secret');
const printed = () => logSpy.mock.calls.flat().join('\n');

describe('due-soon reminders', () => {
  test('emails the assignee about a task due soon', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id, { dueDate: inHours(5) });

    const res = await runReminders();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ skipped: false, checked: 1, sent: 1, failed: 0 });
    expect(printed()).toContain('mia@example.com');
    expect(printed()).toContain('Book the venue');
  });

  test('reminds each task only once', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id, { dueDate: inHours(5) });

    await runReminders();
    const second = await runReminders();
    expect(second.body).toMatchObject({ checked: 0, sent: 0 });
  });

  test('skips tasks that are already completed', async () => {
    const { officer, member, club, event } = await setupEvent();
    const task = await createTask(officer, club.id, event.id, member.id, { dueDate: inHours(5) });
    await as(member).patch(`/api/tasks/${task.id}`, { completed: true });

    const res = await runReminders();
    expect(res.body.checked).toBe(0);
  });

  test('skips tasks that are not due within 24 hours', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id, { dueDate: inHours(48) });
    const res = await runReminders();
    expect(res.body.checked).toBe(0);
  });

  test('skips tasks that are already overdue', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id, { dueDate: inHours(-2) });
    const res = await runReminders();
    expect(res.body.checked).toBe(0);
  });

  test('respects the reminders setting', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id, { dueDate: inHours(5) });

    await as(member).patch('/api/users/me/settings', { remindersEnabled: false });
    expect((await runReminders()).body.checked).toBe(0);

    await as(member).patch('/api/users/me/settings', { remindersEnabled: true });
    expect((await runReminders()).body).toMatchObject({ checked: 1, sent: 1 });
  });

  test('skips tasks whose assignee has left the club', async () => {
    const { officer, member, club, event } = await setupEvent();
    await createTask(officer, club.id, event.id, member.id, { dueDate: inHours(5) });
    await as(officer).delete(`/api/clubs/${club.id}/members/${member.id}`);

    const res = await runReminders();
    expect(res.body.checked).toBe(0);
  });
});

describe('the scheduler endpoint', () => {
  test('rejects a wrong secret', async () => {
    const res = await api.post('/api/internal/send-reminders').set('x-cron-secret', 'wrong');
    expect(res.status).toBe(401);
  });

  test('rejects a missing secret', async () => {
    const res = await api.post('/api/internal/send-reminders');
    expect(res.status).toBe(401);
  });
});

describe('reminder settings', () => {
  test('reminders are on by default and the setting can be changed', async () => {
    const { member } = await setupEvent();
    expect((await as(member).get('/api/users/me/settings')).body).toEqual({ remindersEnabled: true });

    await as(member).patch('/api/users/me/settings', { remindersEnabled: false });
    expect((await as(member).get('/api/users/me/settings')).body).toEqual({ remindersEnabled: false });
  });

  test('rejects a value that is not true or false', async () => {
    const { member } = await setupEvent();
    const res = await as(member).patch('/api/users/me/settings', { remindersEnabled: 'yes' });
    expect(res.status).toBe(400);
  });

  test('requires login', async () => {
    const res = await api.get('/api/users/me/settings');
    expect(res.status).toBe(401);
  });
});