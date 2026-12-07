// server/tests/notifications.test.js
const { buildReminderEmail, createReminderEmailObserver } = require('../src/notifications/reminderEmail');
const { createMailer } = require('../src/notifications/mailer');
const { logReminderObserver } = require('../src/notifications/logObserver');

const payload = {
  taskId: 1,
  taskTitle: 'Print flyers',
  dueDate: '2027-03-01T12:00:00Z',
  assignee: { id: 20, name: 'Sam', email: 'sam@example.com' },
  eventTitle: 'Spring Fundraiser',
  clubId: 1,
  clubName: 'Chess Club',
};

describe('buildReminderEmail', () => {
  test('addresses the assignee and names the task in the subject', () => {
    const email = buildReminderEmail(payload, 'UTC');
    expect(email.to).toBe('sam@example.com');
    expect(email.subject).toContain('Print flyers');
  });

  test('mentions the person, event, club, and due date in the body', () => {
    const { text } = buildReminderEmail(payload, 'UTC');
    expect(text).toContain('Sam');
    expect(text).toContain('Spring Fundraiser');
    expect(text).toContain('Chess Club');
    expect(text).toContain('March 1, 2027');
  });
});

describe('createReminderEmailObserver', () => {
  test('sends the reminder through the mailer', async () => {
    const mailer = { send: jest.fn(async () => {}) };
    await createReminderEmailObserver(mailer)(payload);
    expect(mailer.send).toHaveBeenCalledWith(expect.objectContaining({ to: 'sam@example.com' }));
  });

  test('passes mailer failures up so the task can be retried', async () => {
    const mailer = {
      send: jest.fn(async () => {
        throw new Error('SMTP down');
      }),
    };
    await expect(createReminderEmailObserver(mailer)(payload)).rejects.toThrow('SMTP down');
  });
});

describe('createMailer', () => {
  test('prints emails to the console when no SMTP host is set', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const mailer = createMailer({});
    await mailer.send({ to: 'sam@example.com', subject: 'Hi', text: 'Hello' });
    expect(mailer.mode).toBe('console');
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('sam@example.com'));
    logSpy.mockRestore();
  });
});

describe('logReminderObserver', () => {
  test('writes a log line naming the task', () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    logReminderObserver(payload);
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('task 1'));
    logSpy.mockRestore();
  });
});