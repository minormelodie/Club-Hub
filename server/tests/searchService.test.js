// server/tests/searchService.test.js
// Tests for the search rules, using a fake repository.
const { createSearchService } = require('../src/services/searchService');

function makeService() {
  const searchRepo = {
    search: jest.fn(async () => ({ events: [{ id: 1, title: 'Spring Fundraiser' }], tasks: [] })),
  };
  return { service: createSearchService(searchRepo), searchRepo };
}

describe('search', () => {
  test('trims the term and wraps it for a "contains" search', async () => {
    const { service, searchRepo } = makeService();
    await service.search({ userId: 20, q: '  poster ' });
    expect(searchRepo.search).toHaveBeenCalledWith(20, '%poster%');
  });

  test('escapes % and _ so they are searched as plain text', async () => {
    const { service, searchRepo } = makeService();
    await service.search({ userId: 20, q: '50%_off' });
    expect(searchRepo.search).toHaveBeenCalledWith(20, '%50\\%\\_off%');
  });

  test('escapes backslashes', async () => {
    const { service, searchRepo } = makeService();
    await service.search({ userId: 20, q: 'a\\b' });
    expect(searchRepo.search).toHaveBeenCalledWith(20, '%a\\\\b%');
  });

  test('returns what the repository finds', async () => {
    const { service } = makeService();
    const results = await service.search({ userId: 20, q: 'fund' });
    expect(results.events).toHaveLength(1);
  });

  test('rejects a missing term', async () => {
    const { service, searchRepo } = makeService();
    await expect(service.search({ userId: 20, q: undefined })).rejects.toMatchObject({ status: 400 });
    expect(searchRepo.search).not.toHaveBeenCalled();
  });

  test('rejects a term shorter than 2 characters', async () => {
    const { service } = makeService();
    await expect(service.search({ userId: 20, q: ' a ' })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects a term over 100 characters', async () => {
    const { service } = makeService();
    await expect(service.search({ userId: 20, q: 'a'.repeat(101) })).rejects.toMatchObject({ status: 400 });
  });
});