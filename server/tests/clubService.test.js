// server/tests/clubService.test.js
const { createClubService } = require('../src/services/clubService');

function makeFakeRepo() {
  return {
    createWithOfficer: jest.fn(async (club) => ({ id: 1, ...club })),
    listByUser: jest.fn(async () => [{ id: 1, name: 'Chess Club', role: 'officer' }]),
  };
}

describe('clubService', () => {
  test('creates a club with a trimmed name and the owner id', async () => {
    const repo = makeFakeRepo();
    const club = await createClubService(repo).createClub({ name: '  Chess Club ', ownerId: 7 });
    expect(club.name).toBe('Chess Club');
    expect(repo.createWithOfficer).toHaveBeenCalledWith({ name: 'Chess Club', description: '', ownerId: 7 });
  });

  test('rejects an empty name', async () => {
    const repo = makeFakeRepo();
    await expect(createClubService(repo).createClub({ name: '   ', ownerId: 7 })).rejects.toMatchObject({
      status: 400,
    });
    expect(repo.createWithOfficer).not.toHaveBeenCalled();
  });

  test('rejects a name over 100 characters', async () => {
    const longName = 'a'.repeat(101);
    await expect(createClubService(makeFakeRepo()).createClub({ name: longName, ownerId: 7 })).rejects.toMatchObject({
      status: 400,
    });
  });

  test('lists the clubs for a user', async () => {
    const repo = makeFakeRepo();
    const clubs = await createClubService(repo).listMyClubs(7);
    expect(clubs).toHaveLength(1);
    expect(repo.listByUser).toHaveBeenCalledWith(7);
  });
});