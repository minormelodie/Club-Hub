// server/tests/membershipService.test.js
// Uses a fake in-memory repository, so no database is needed.
const { createMembershipService } = require('../src/services/membershipService');

// User 10 is the officer of club 1, user 20 is a regular member.
function makeFakeRepo() {
  const clubs = [{ id: 1, name: 'Chess Club', join_code: 'ABCD1234' }];
  const memberships = [
    { club_id: 1, user_id: 10, role: 'officer' },
    { club_id: 1, user_id: 20, role: 'member' },
  ];
  return {
    findMembership: async (clubId, userId) =>
      memberships.find((m) => m.club_id === clubId && m.user_id === userId) || null,
    setJoinCode: jest.fn(async () => {}),
    findClubByJoinCode: async (code) => clubs.find((c) => c.join_code === code) || null,
    addMember: jest.fn(async () => {}),
    listMembers: async (clubId) => memberships.filter((m) => m.club_id === clubId),
    removeMember: jest.fn(async () => {}),
  };
}

describe('generateJoinCode', () => {
  test('lets an officer generate and save a code', async () => {
    const repo = makeFakeRepo();
    const { joinCode } = await createMembershipService(repo).generateJoinCode({ clubId: 1, userId: 10 });
    expect(joinCode).toMatch(/^[0-9A-F]{8}$/);
    expect(repo.setJoinCode).toHaveBeenCalledWith(1, joinCode);
  });

  test('rejects a regular member', async () => {
    const service = createMembershipService(makeFakeRepo());
    await expect(service.generateJoinCode({ clubId: 1, userId: 20 })).rejects.toMatchObject({ status: 403 });
  });

  test('rejects someone who is not in the club', async () => {
    const service = createMembershipService(makeFakeRepo());
    await expect(service.generateJoinCode({ clubId: 1, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });
});

describe('joinClub', () => {
  test('adds the user as a member, ignoring case and spaces in the code', async () => {
    const repo = makeFakeRepo();
    const result = await createMembershipService(repo).joinClub({ code: ' abcd1234 ', userId: 30 });
    expect(result).toEqual({ id: 1, name: 'Chess Club', role: 'member' });
    expect(repo.addMember).toHaveBeenCalledWith(1, 30);
  });

  test('rejects an invalid code', async () => {
    const service = createMembershipService(makeFakeRepo());
    await expect(service.joinClub({ code: 'WRONG123', userId: 30 })).rejects.toMatchObject({ status: 404 });
  });

  test('rejects someone who is already a member', async () => {
    const repo = makeFakeRepo();
    await expect(createMembershipService(repo).joinClub({ code: 'ABCD1234', userId: 20 })).rejects.toMatchObject({
      status: 409,
    });
    expect(repo.addMember).not.toHaveBeenCalled();
  });

  test('rejects an empty code', async () => {
    const service = createMembershipService(makeFakeRepo());
    await expect(service.joinClub({ code: '  ', userId: 30 })).rejects.toMatchObject({ status: 400 });
  });
});

describe('listMembers', () => {
  test('lets an officer see the member list', async () => {
    const members = await createMembershipService(makeFakeRepo()).listMembers({ clubId: 1, userId: 10 });
    expect(members).toHaveLength(2);
  });

  test('rejects a regular member', async () => {
    const service = createMembershipService(makeFakeRepo());
    await expect(service.listMembers({ clubId: 1, userId: 20 })).rejects.toMatchObject({ status: 403 });
  });
});

describe('removeMember', () => {
  test('lets an officer remove a member', async () => {
    const repo = makeFakeRepo();
    await createMembershipService(repo).removeMember({ clubId: 1, userId: 10, targetUserId: 20 });
    expect(repo.removeMember).toHaveBeenCalledWith(1, 20);
  });

  test('does not allow removing an officer', async () => {
    const repo = makeFakeRepo();
    await expect(
      createMembershipService(repo).removeMember({ clubId: 1, userId: 10, targetUserId: 10 })
    ).rejects.toMatchObject({ status: 400 });
    expect(repo.removeMember).not.toHaveBeenCalled();
  });

  test('returns not found for someone who is not in the club', async () => {
    const service = createMembershipService(makeFakeRepo());
    await expect(service.removeMember({ clubId: 1, userId: 10, targetUserId: 99 })).rejects.toMatchObject({
      status: 404,
    });
  });
});