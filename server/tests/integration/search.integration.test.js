// server/tests/integration/search.integration.test.js
const {
  api,
  as,
  setupClub,
  createEvent,
  createTask,
  setupDatabase,
  resetData,
  closeDatabase,
} = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

describe('search', () => {
  test('finds events by title, location, or description, ignoring letter case', async () => {
    const { officer, member, club } = await setupClub();
    await createEvent(officer, club.id, {
      title: 'Spring Fundraiser',
      location: 'Founders Hall',
      description: 'Bring snacks',
    });

    for (const term of ['FUNDRAISER', 'founders', 'snacks']) {
      const res = await as(member).get(`/api/search?q=${term}`);
      expect(res.status).toBe(200);
      expect(res.body.events.map((e) => e.title)).toEqual(['Spring Fundraiser']);
    }
  });

  test('finds tasks by title and points them at their event', async () => {
    const { officer, member, club } = await setupClub();
    const event = await createEvent(officer, club.id);
    await createTask(officer, club.id, event.id, member.id, { title: 'Print posters' });

    const res = await as(member).get('/api/search?q=posters');
    expect(res.body.tasks).toHaveLength(1);
    expect(res.body.tasks[0]).toMatchObject({ title: 'Print posters', event_id: event.id, club_id: club.id });
  });

  test('includes archived events and marks them as archived', async () => {
    const { officer, member, club } = await setupClub();
    const event = await createEvent(officer, club.id, { title: 'Winter Social' });
    await as(officer).post(`/api/clubs/${club.id}/events/${event.id}/archive`);

    const res = await as(member).get('/api/search?q=social');
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].archived).toBe(true);
  });

  test('only searches the clubs you belong to', async () => {
    const { officer, outsider, club } = await setupClub();
    const event = await createEvent(officer, club.id, { title: 'Secret Plans' });
    await createTask(officer, club.id, event.id, officer.id, { title: 'Secret task' });

    const res = await as(outsider).get('/api/search?q=secret');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ events: [], tasks: [] });
  });

  test('treats % as a normal character instead of a wildcard', async () => {
    const { officer, member, club } = await setupClub();
    await createEvent(officer, club.id, { title: 'Save 5% now' });
    await createEvent(officer, club.id, { title: 'Save 50 now' });

    const res = await as(member).get(`/api/search?q=${encodeURIComponent('5%')}`);
    expect(res.body.events.map((e) => e.title)).toEqual(['Save 5% now']);
  });

  test('rejects a missing or too-short search term', async () => {
    const { member } = await setupClub();
    expect((await as(member).get('/api/search')).status).toBe(400);
    expect((await as(member).get('/api/search?q=a')).status).toBe(400);
  });

  test('requires login', async () => {
    const res = await api.get('/api/search?q=fundraiser');
    expect(res.status).toBe(401);
  });
});