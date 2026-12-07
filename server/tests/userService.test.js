// server/tests/userService.test.js
const { createUserService } = require('../src/services/userService');

function makeService(existing = { reminders_enabled: true }) {
  const userRepo = {
    findSettings: jest.fn(async () => existing),
    setRemindersEnabled: jest.fn(async (id, enabled) => (existing ? { reminders_enabled: enabled } : null)),
  };
  return { service: createUserService(userRepo), userRepo };
}

describe('getSettings', () => {
  test('returns the reminder setting', async () => {
    const { service } = makeService({ reminders_enabled: false });
    expect(await service.getSettings(20)).toEqual({ remindersEnabled: false });
  });

  test('returns not found for an unknown user', async () => {
    const { service } = makeService(null);
    await expect(service.getSettings(99)).rejects.toMatchObject({ status: 404 });
  });
});

describe('updateSettings', () => {
  test('turns reminders off', async () => {
    const { service, userRepo } = makeService();
    const result = await service.updateSettings({ userId: 20, remindersEnabled: false });
    expect(userRepo.setRemindersEnabled).toHaveBeenCalledWith(20, false);
    expect(result).toEqual({ remindersEnabled: false });
  });

  test('rejects a value that is not true or false', async () => {
    const { service, userRepo } = makeService();
    await expect(service.updateSettings({ userId: 20, remindersEnabled: 'yes' })).rejects.toMatchObject({
      status: 400,
    });
    expect(userRepo.setRemindersEnabled).not.toHaveBeenCalled();
  });

  test('rejects a missing value', async () => {
    const { service } = makeService();
    await expect(service.updateSettings({ userId: 20 })).rejects.toMatchObject({ status: 400 });
  });

  test('returns not found for an unknown user', async () => {
    const { service } = makeService(null);
    await expect(service.updateSettings({ userId: 99, remindersEnabled: true })).rejects.toMatchObject({
      status: 404,
    });
  });
});