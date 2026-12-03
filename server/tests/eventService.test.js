// server/tests/eventService.test.js
// Uses fake in-memory repositories, so no database is needed.
const { createEventService } = require('../src/services/eventService');

// User 10 is the officer of club 1, user 20 is a regular member.
function makeFakes() {
  const memberships = [
    { club_id: 1, user_id: 10, role: 'officer' },
    { club_id: 1, user_id: 20, role: 'member' },
  ];
  const events = [{ id: 5, club_id: 1, title: 'Game Night' }];

  const membershipRepo = {
    findMembership: async (clubId, userId) =>
      memberships.find((m) => m.club_id === clubId && m.user_id === userId) || null,
  };
  const eventRepo = {
    create: jest.fn(async (event) => ({ id: 6, ...event })),
    listUpcoming: jest.fn(async () => events),
    findById: async (clubId, eventId) => events.find((e) => e.id === eventId && e.club_id === clubId) || null,
    update: jest.fn(async (eventId, fields) => ({ id: eventId, ...fields })),
    remove: jest.fn(async () => {}),
  };
  return { membershipRepo, eventRepo };
}

function makeService() {
  const { membershipRepo, eventRepo } = makeFakes();
  return { service: createEventService(eventRepo, membershipRepo), eventRepo };
}

const validEvent = { clubId: 1, userId: 10, title: '  Game Night ', eventDate: '2027-02-10T19:00:00Z', location: ' Student Center ' };

describe('createEvent', () => {
  test('lets an officer create an event with cleaned fields', async () => {
    const { service, eventRepo } = makeService();
    await service.createEvent(validEvent);
    expect(eventRepo.create).toHaveBeenCalledWith({
      clubId: 1,
      title: 'Game Night',
      eventDate: '2027-02-10T19:00:00.000Z',
      location: 'Student Center',
      description: '',
      createdBy: 10,
    });
  });

  test('rejects a regular member', async () => {
    const { service, eventRepo } = makeService();
    await expect(service.createEvent({ ...validEvent, userId: 20 })).rejects.toMatchObject({ status: 403 });
    expect(eventRepo.create).not.toHaveBeenCalled();
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.createEvent({ ...validEvent, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });

  test('rejects an empty title', async () => {
    const { service } = makeService();
    await expect(service.createEvent({ ...validEvent, title: '   ' })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects a missing date', async () => {
    const { service } = makeService();
    await expect(service.createEvent({ ...validEvent, eventDate: undefined })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects an invalid date', async () => {
    const { service } = makeService();
    await expect(service.createEvent({ ...validEvent, eventDate: 'not-a-date' })).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('listUpcoming', () => {
  test('lets a regular member see the events', async () => {
    const { service } = makeService();
    const events = await service.listUpcoming({ clubId: 1, userId: 20 });
    expect(events).toHaveLength(1);
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.listUpcoming({ clubId: 1, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });
});

describe('updateEvent', () => {
  const edit = { clubId: 1, eventId: 5, userId: 10, title: 'Game Night (moved)', eventDate: '2027-03-01T18:00:00Z' };

  test('lets an officer edit an event', async () => {
    const { service, eventRepo } = makeService();
    await service.updateEvent(edit);
    expect(eventRepo.update).toHaveBeenCalledWith(5, {
      title: 'Game Night (moved)',
      eventDate: '2027-03-01T18:00:00.000Z',
      location: '',
      description: '',
    });
  });

  test('rejects a regular member', async () => {
    const { service, eventRepo } = makeService();
    await expect(service.updateEvent({ ...edit, userId: 20 })).rejects.toMatchObject({ status: 403 });
    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.updateEvent({ ...edit, eventId: 999 })).rejects.toMatchObject({ status: 404 });
  });
});

describe('deleteEvent', () => {
  test('lets an officer delete an event', async () => {
    const { service, eventRepo } = makeService();
    await service.deleteEvent({ clubId: 1, eventId: 5, userId: 10 });
    expect(eventRepo.remove).toHaveBeenCalledWith(5);
  });

  test('rejects a regular member', async () => {
    const { service, eventRepo } = makeService();
    await expect(service.deleteEvent({ clubId: 1, eventId: 5, userId: 20 })).rejects.toMatchObject({ status: 403 });
    expect(eventRepo.remove).not.toHaveBeenCalled();
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.deleteEvent({ clubId: 1, eventId: 999, userId: 10 })).rejects.toMatchObject({
      status: 404,
    });
  });
});