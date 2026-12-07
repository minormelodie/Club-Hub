// server/tests/integration/attachments.integration.test.js
const { as, setupEvent, createEvent, setupDatabase, resetData, closeDatabase } = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

const linkUrl = (club, event) => `/api/clubs/${club.id}/events/${event.id}/attachments`;
const validLink = { title: ' Venue contract ', url: 'https://drive.google.com/file/d/abc123/view', note: 'Sign by Friday' };

describe('adding links', () => {
  test('a member adds a link with a note, and everyone sees who added it', async () => {
    const { officer, member, club, event } = await setupEvent();
    const res = await as(member).post(linkUrl(club, event), validLink);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Venue contract',
      url: 'https://drive.google.com/file/d/abc123/view',
      note: 'Sign by Friday',
    });

    const list = await as(officer).get(linkUrl(club, event));
    expect(list.body).toHaveLength(1);
    expect(list.body[0].added_by_name).toBe('Mia');
  });

  test('rejects links that are not http or https', async () => {
    const { member, club, event } = await setupEvent();
    for (const url of ['javascript:alert(1)', 'not a link', 'ftp://example.com/file']) {
      const res = await as(member).post(linkUrl(club, event), { ...validLink, url });
      expect(res.status).toBe(400);
    }
  });

  test('rejects a missing title', async () => {
    const { member, club, event } = await setupEvent();
    const res = await as(member).post(linkUrl(club, event), { ...validLink, title: '   ' });
    expect(res.status).toBe(400);
  });

  test('outsiders cannot add or see links', async () => {
    const { outsider, club, event } = await setupEvent();
    expect((await as(outsider).post(linkUrl(club, event), validLink)).status).toBe(404);
    expect((await as(outsider).get(linkUrl(club, event))).status).toBe(404);
  });
});

describe('removing links', () => {
  test('the author can remove their own link', async () => {
    const { member, club, event } = await setupEvent();
    const link = await as(member).post(linkUrl(club, event), validLink);
    const res = await as(member).delete(`${linkUrl(club, event)}/${link.body.id}`);
    expect(res.status).toBe(204);
    expect((await as(member).get(linkUrl(club, event))).body).toEqual([]);
  });

  test('a member cannot remove someone else\'s link', async () => {
    const { officer, member, club, event } = await setupEvent();
    const link = await as(officer).post(linkUrl(club, event), validLink);
    const res = await as(member).delete(`${linkUrl(club, event)}/${link.body.id}`);
    expect(res.status).toBe(403);
  });

  test('an officer can remove a member\'s link', async () => {
    const { officer, member, club, event } = await setupEvent();
    const link = await as(member).post(linkUrl(club, event), validLink);
    const res = await as(officer).delete(`${linkUrl(club, event)}/${link.body.id}`);
    expect(res.status).toBe(204);
  });

  test('a link is only found under its own event', async () => {
    const { officer, member, club, event } = await setupEvent();
    const otherEvent = await createEvent(officer, club.id, { title: 'Other event' });
    const link = await as(member).post(linkUrl(club, event), validLink);
    const res = await as(officer).delete(`${linkUrl(club, otherEvent)}/${link.body.id}`);
    expect(res.status).toBe(404);
  });
});