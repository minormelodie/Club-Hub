// server/tests/integration/clubs.integration.test.js
const { api, as, signUp, setupClub, setupDatabase, resetData, closeDatabase } = require('./helpers');

beforeAll(setupDatabase);
beforeEach(resetData);
afterAll(closeDatabase);

describe('creating and listing clubs', () => {
  test('the creator becomes an officer and sees the club in their list', async () => {
    const olivia = await signUp('Olivia');
    const created = await as(olivia).post('/api/clubs', { name: '  Chess Club ', description: 'Weekly games' });
    expect(created.status).toBe(201);
    expect(created.body.name).toBe('Chess Club');

    const list = await as(olivia).get('/api/clubs');
    expect(list.body).toEqual([expect.objectContaining({ id: created.body.id, name: 'Chess Club', role: 'officer' })]);
  });

  test('rejects an empty club name', async () => {
    const olivia = await signUp('Olivia');
    const res = await as(olivia).post('/api/clubs', { name: '   ' });
    expect(res.status).toBe(400);
  });

  test('requires login', async () => {
    const res = await api.post('/api/clubs').send({ name: 'Chess Club' });
    expect(res.status).toBe(401);
  });

  test('only lists the clubs you belong to', async () => {
    const { outsider } = await setupClub();
    const list = await as(outsider).get('/api/clubs');
    expect(list.status).toBe(200);
    expect(list.body).toEqual([]);
  });
});

describe('invites and membership', () => {
  test('a member joins with the join code and gets the member role', async () => {
    const { member, club } = await setupClub();
    const list = await as(member).get('/api/clubs');
    expect(list.body).toEqual([expect.objectContaining({ id: club.id, role: 'member' })]);
  });

  test('the officer can see everyone in the club', async () => {
    const { officer, club } = await setupClub();
    const res = await as(officer).get(`/api/clubs/${club.id}/members`);
    expect(res.status).toBe(200);
    expect(res.body.map((m) => m.role).sort()).toEqual(['member', 'officer']);
  });

  test('keeps the member list private from members and outsiders', async () => {
    const { member, outsider, club } = await setupClub();
    expect((await as(member).get(`/api/clubs/${club.id}/members`)).status).toBe(403);
    expect((await as(outsider).get(`/api/clubs/${club.id}/members`)).status).toBe(404);
  });

  test('only officers can create join codes', async () => {
    const { member, club } = await setupClub();
    const res = await as(member).post(`/api/clubs/${club.id}/join-code`);
    expect(res.status).toBe(403);
  });

  test('rejects invalid and empty join codes', async () => {
    const { outsider } = await setupClub();
    expect((await as(outsider).post('/api/clubs/join', { code: 'NOPE1234' })).status).toBe(404);
    expect((await as(outsider).post('/api/clubs/join', { code: '  ' })).status).toBe(400);
  });

  test('rejects joining a club you are already in', async () => {
    const { officer, member, club } = await setupClub();
    const code = await as(officer).post(`/api/clubs/${club.id}/join-code`);
    const res = await as(member).post('/api/clubs/join', { code: code.body.joinCode });
    expect(res.status).toBe(409);
  });

  test('accepts a join code in any letter case with extra spaces', async () => {
    const { officer, outsider, club } = await setupClub();
    const code = await as(officer).post(`/api/clubs/${club.id}/join-code`);
    const res = await as(outsider).post('/api/clubs/join', { code: `  ${code.body.joinCode.toLowerCase()} ` });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('member');
  });

  test('a new join code replaces the old one', async () => {
    const { officer, outsider, club } = await setupClub();
    const first = await as(officer).post(`/api/clubs/${club.id}/join-code`);
    const second = await as(officer).post(`/api/clubs/${club.id}/join-code`);
    expect(first.body.joinCode).not.toBe(second.body.joinCode);

    expect((await as(outsider).post('/api/clubs/join', { code: first.body.joinCode })).status).toBe(404);
    expect((await as(outsider).post('/api/clubs/join', { code: second.body.joinCode })).status).toBe(200);
  });
});

describe('removing members', () => {
  test('an officer can remove a member, who then loses access', async () => {
    const { officer, member, club } = await setupClub();
    const res = await as(officer).delete(`/api/clubs/${club.id}/members/${member.id}`);
    expect(res.status).toBe(204);

    expect((await as(member).get('/api/clubs')).body).toEqual([]);
    expect((await as(member).get(`/api/clubs/${club.id}/events`)).status).toBe(404);
  });

  test('members cannot remove anyone', async () => {
    const { officer, member, club } = await setupClub();
    const res = await as(member).delete(`/api/clubs/${club.id}/members/${officer.id}`);
    expect(res.status).toBe(403);
  });

  test('officers cannot be removed', async () => {
    const { officer, club } = await setupClub();
    const res = await as(officer).delete(`/api/clubs/${club.id}/members/${officer.id}`);
    expect(res.status).toBe(400);
  });

  test('reports someone who is not in the club as not found', async () => {
    const { officer, outsider, club } = await setupClub();
    const res = await as(officer).delete(`/api/clubs/${club.id}/members/${outsider.id}`);
    expect(res.status).toBe(404);
  });

  test('rejects a malformed club id', async () => {
    const { officer } = await setupClub();
    const res = await as(officer).get('/api/clubs/abc/members');
    expect(res.status).toBe(400);
  });
});