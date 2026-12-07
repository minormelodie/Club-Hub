// server/tests/integration/events.integration.test.js
const { as, setupClub, createEvent, inDays, setupDatabase, resetData, closeDatabase } = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

describe('creating events', () => {
  test('an officer creates an event that members can see', async () => {
    const { officer, member, club } = await setupClub();
    const res = await as(officer).post(`/api/clubs/${club.id}/events`, {
      title: ' Game Night ',
      eventDate: inDays(7),
      location: 'Student Center',
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: 'Game Night', location: 'Student Center', club_id: club.id });

    const list = await as(member).get(`/api/clubs/${club.id}/events`);
    expect(list.body.map((e) => e.title)).toEqual(['Game Night']);
  });

  test('members cannot create events', async () => {
    const { member, club } = await setupClub();
    const res = await as(member).post(`/api/clubs/${club.id}/events`, { title: 'Sneaky', eventDate: inDays(2) });
    expect(res.status).toBe(403);
  });

  test('outsiders cannot see a club\'s events', async () => {
    const { outsider, club } = await setupClub();
    const res = await as(outsider).get(`/api/clubs/${club.id}/events`);
    expect(res.status).toBe(404);
  });

  test('rejects an empty title', async () => {
    const { officer, club } = await setupClub();
    const res = await as(officer).post(`/api/clubs/${club.id}/events`, { title: '   ', eventDate: inDays(2) });
    expect(res.status).toBe(400);
  });

  test('rejects an invalid date', async () => {
    const { officer, club } = await setupClub();
    const res = await as(officer).post(`/api/clubs/${club.id}/events`, { title: 'Bad date', eventDate: 'not-a-date' });
    expect(res.status).toBe(400);
  });
});

describe('listing events', () => {
  test('lists upcoming events soonest first', async () => {
    const { officer, member, club } = await setupClub();
    await createEvent(officer, club.id, { title: 'Later', eventDate: inDays(20) });
    await createEvent(officer, club.id, { title: 'Sooner', eventDate: inDays(3) });

    const list = await as(member).get(`/api/clubs/${club.id}/events`);
    expect(list.body.map((e) => e.title)).toEqual(['Sooner', 'Later']);
  });

  test('past events are not listed but can still be opened', async () => {
    const { officer, member, club } = await setupClub();
    const past = await createEvent(officer, club.id, { title: 'Old news', eventDate: inDays(-5) });

    expect((await as(member).get(`/api/clubs/${club.id}/events`)).body).toEqual([]);
    const opened = await as(member).get(`/api/clubs/${club.id}/events/${past.id}`);
    expect(opened.status).toBe(200);
    expect(opened.body.title).toBe('Old news');
  });
});

describe('editing and deleting', () => {
  test('an officer edits an event', async () => {
    const { officer, club } = await setupClub();
    const event = await createEvent(officer, club.id);
    const res = await as(officer).put(`/api/clubs/${club.id}/events/${event.id}`, {
      title: 'Game Night (moved)',
      eventDate: inDays(9),
      location: 'Library',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'Game Night (moved)', location: 'Library' });

    const opened = await as(officer).get(`/api/clubs/${club.id}/events/${event.id}`);
    expect(opened.body.title).toBe('Game Night (moved)');
  });

  test('members cannot edit or delete events', async () => {
    const { officer, member, club } = await setupClub();
    const event = await createEvent(officer, club.id);
    const edit = await as(member).put(`/api/clubs/${club.id}/events/${event.id}`, { title: 'Hacked', eventDate: inDays(1) });
    const remove = await as(member).delete(`/api/clubs/${club.id}/events/${event.id}`);
    expect(edit.status).toBe(403);
    expect(remove.status).toBe(403);
  });

  test('an officer deletes an event', async () => {
    const { officer, club } = await setupClub();
    const event = await createEvent(officer, club.id);
    const res = await as(officer).delete(`/api/clubs/${club.id}/events/${event.id}`);
    expect(res.status).toBe(204);
    expect((await as(officer).get(`/api/clubs/${club.id}/events/${event.id}`)).status).toBe(404);
  });
});

describe('archiving', () => {
  test('archiving hides an event from upcoming, and restoring brings it back', async () => {
    const { officer, member, club } = await setupClub();
    const event = await createEvent(officer, club.id);

    const archived = await as(officer).post(`/api/clubs/${club.id}/events/${event.id}/archive`);
    expect(archived.body.archived).toBe(true);
    expect((await as(member).get(`/api/clubs/${club.id}/events`)).body).toEqual([]);
    const archivedList = await as(member).get(`/api/clubs/${club.id}/events/archived`);
    expect(archivedList.body.map((e) => e.id)).toEqual([event.id]);

    const restored = await as(officer).post(`/api/clubs/${club.id}/events/${event.id}/restore`);
    expect(restored.body.archived).toBe(false);
    expect((await as(member).get(`/api/clubs/${club.id}/events`)).body.map((e) => e.id)).toEqual([event.id]);
  });

  test('members cannot archive or restore events', async () => {
    const { officer, member, club } = await setupClub();
    const event = await createEvent(officer, club.id);
    expect((await as(member).post(`/api/clubs/${club.id}/events/${event.id}/archive`)).status).toBe(403);
    expect((await as(member).post(`/api/clubs/${club.id}/events/${event.id}/restore`)).status).toBe(403);
  });
});

describe('club boundaries', () => {
  test('an event cannot be reached through another club or by an outsider', async () => {
    const { officer, outsider, club } = await setupClub();
    const event = await createEvent(officer, club.id);
    const otherClub = await as(outsider).post('/api/clubs', { name: 'Other Club' });

    const throughOtherClub = await as(outsider).get(`/api/clubs/${otherClub.body.id}/events/${event.id}`);
    const direct = await as(outsider).get(`/api/clubs/${club.id}/events/${event.id}`);
    expect(throughOtherClub.status).toBe(404);
    expect(direct.status).toBe(404);
  });
});