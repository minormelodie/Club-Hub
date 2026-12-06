// server/tests/eventArchive.test.js
// Tests for opening, archiving, and restoring events, using fake repositories.
const { createEventService } = require('../src/services/eventService');

// Club 1: user 10 is the officer, user 20 is a member. Event 5 is in club 1.
function makeService() {
  const memberships = [
    { club_id: 1, user_id: 10, role: 'officer' },
    { club_id: 1, user_id: 20, role: 'member' },
  ];
  const events = [{ id: 5, club_id: 1, title: 'Game Night', archived: false }];

  const membershipRepo = {
    findMembership: async (clubId, userId) =>
      memberships.find((m) => m.club_id === clubId && m.user_id === userId) || null,
  };
  const eventRepo = {
    findById: async (clubId, eventId) => events.find((e) => e.id === eventId && e.club_id === clubId) || null,
    listArchived: jest.fn(async () => [{ id: 9, title: 'Old Event', archived: true }]),
    setArchived: jest.fn(async (id, archived) => ({ id, archived })),
  };
  return { service: createEventService(eventRepo, membershipRepo), eventRepo };
}

describe('getEvent', () => {
  test('lets a member open an event', async () => {
    const { service } = makeService();
    const event = await service.getEvent({ clubId: 1, eventId: 5, userId: 20 });
    expect(event.title).toBe('Game Night');
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.getEvent({ clubId: 1, eventId: 5, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.getEvent({ clubId: 1, eventId: 999, userId: 20 })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('listArchived', () => {
  test('lets a member see archived events', async () => {
    const { service } = makeService();
    const events = await service.listArchived({ clubId: 1, userId: 20 });
    expect(events).toHaveLength(1);
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.listArchived({ clubId: 1, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });
});

describe('archiveEvent', () => {
  const target = { clubId: 1, eventId: 5 };

  test('lets an officer archive an event', async () => {
    const { service, eventRepo } = makeService();
    await service.archiveEvent({ ...target, userId: 10 });
    expect(eventRepo.setArchived).toHaveBeenCalledWith(5, true);
  });

  test('rejects a regular member', async () => {
    const { service, eventRepo } = makeService();
    await expect(service.archiveEvent({ ...target, userId: 20 })).rejects.toMatchObject({ status: 403 });
    expect(eventRepo.setArchived).not.toHaveBeenCalled();
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.archiveEvent({ ...target, eventId: 999, userId: 10 })).rejects.toMatchObject({
      status: 404,
    });
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.archiveEvent({ ...target, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });
});

describe('restoreEvent', () => {
  const target = { clubId: 1, eventId: 5 };

  test('lets an officer restore an event', async () => {
    const { service, eventRepo } = makeService();
    await service.restoreEvent({ ...target, userId: 10 });
    expect(eventRepo.setArchived).toHaveBeenCalledWith(5, false);
  });

  test('rejects a regular member', async () => {
    const { service, eventRepo } = makeService();
    await expect(service.restoreEvent({ ...target, userId: 20 })).rejects.toMatchObject({ status: 403 });
    expect(eventRepo.setArchived).not.toHaveBeenCalled();
  });
});