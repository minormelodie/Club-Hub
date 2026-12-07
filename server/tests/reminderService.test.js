// server/tests/reminderService.test.js
// Uses a fake repository and a fake event bus, so no database is needed.
const { createReminderService } = require('../src/services/reminderService');

const dueTask = {
  id: 1,
  title: 'Print flyers',
  due_date: '2027-03-01T12:00:00Z',
  user_id: 20,
  user_name: 'Sam',
  user_email: 'sam@example.com',
  event_title: 'Spring Fundraiser',
  club_id: 1,
  club_name: 'Chess Club',
};

function makeService({ tasks = [dueTask], publishResult = { delivered: 2, failed: 0 }, options } = {}) {
  const reminderRepo = {
    listDueSoon: jest.fn(async () => tasks),
    markReminderSent: jest.fn(async () => {}),
  };
  const eventBus = { publish: jest.fn(async () => publishResult) };
  return { service: createReminderService(reminderRepo, eventBus, options), reminderRepo, eventBus };
}

describe('sendDueSoonReminders', () => {
  test('publishes a task.dueSoon event with the task details', async () => {
    const { service, eventBus } = makeService();
    await service.sendDueSoonReminders();
    expect(eventBus.publish).toHaveBeenCalledWith('task.dueSoon', {
      taskId: 1,
      taskTitle: 'Print flyers',
      dueDate: '2027-03-01T12:00:00Z',
      assignee: { id: 20, name: 'Sam', email: 'sam@example.com' },
      eventTitle: 'Spring Fundraiser',
      clubId: 1,
      clubName: 'Chess Club',
    });
  });

  test('marks the task as reminded after it was delivered', async () => {
    const { service, reminderRepo } = makeService();
    await service.sendDueSoonReminders();
    expect(reminderRepo.markReminderSent).toHaveBeenCalledWith(1);
  });

  test('reports how many tasks were checked and sent', async () => {
    const { service } = makeService();
    expect(await service.sendDueSoonReminders()).toEqual({ skipped: false, checked: 1, sent: 1, failed: 0 });
  });

  test('does not mark a task as reminded when an observer failed, so it is retried', async () => {
    const { service, reminderRepo } = makeService({ publishResult: { delivered: 1, failed: 1 } });
    const result = await service.sendDueSoonReminders();
    expect(reminderRepo.markReminderSent).not.toHaveBeenCalled();
    expect(result).toMatchObject({ sent: 0, failed: 1 });
  });

  test('does not mark a task as reminded when nobody was notified', async () => {
    const { service, reminderRepo } = makeService({ publishResult: { delivered: 0, failed: 0 } });
    await service.sendDueSoonReminders();
    expect(reminderRepo.markReminderSent).not.toHaveBeenCalled();
  });

  test('does nothing when no tasks are due soon', async () => {
    const { service, eventBus } = makeService({ tasks: [] });
    const result = await service.sendDueSoonReminders();
    expect(eventBus.publish).not.toHaveBeenCalled();
    expect(result).toMatchObject({ checked: 0, sent: 0 });
  });

  test('looks 24 hours ahead by default, and uses a custom window when given one', async () => {
    const defaults = makeService();
    await defaults.service.sendDueSoonReminders();
    expect(defaults.reminderRepo.listDueSoon).toHaveBeenCalledWith(24);

    const custom = makeService({ options: { windowHours: 48 } });
    await custom.service.sendDueSoonReminders();
    expect(custom.reminderRepo.listDueSoon).toHaveBeenCalledWith(48);
  });

  test('skips a run that starts while another is still going', async () => {
    const { service, eventBus } = makeService();
    let finish;
    eventBus.publish.mockImplementation(
      () => new Promise((resolve) => {
        finish = () => resolve({ delivered: 1, failed: 0 });
      })
    );

    const first = service.sendDueSoonReminders();
    const second = await service.sendDueSoonReminders();
    expect(second.skipped).toBe(true);

    await new Promise((resolve) => setImmediate(resolve)); // let the first run reach publish
    finish();
    await first;
  });

  test('can run again after a run has finished', async () => {
    const { service } = makeService();
    await service.sendDueSoonReminders();
    const again = await service.sendDueSoonReminders();
    expect(again.skipped).toBe(false);
  });
});