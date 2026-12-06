// server/tests/attachmentService.test.js
// Uses fake in-memory repositories, so no database is needed.
const { createAttachmentService } = require('../src/services/attachmentService');

// Club 1: user 10 is the officer; users 20 and 30 are members.
// Events 5 and 6 belong to club 1. Attachment 1 is on event 5, added by user 20.
function makeService() {
  const memberships = [
    { club_id: 1, user_id: 10, role: 'officer' },
    { club_id: 1, user_id: 20, role: 'member' },
    { club_id: 1, user_id: 30, role: 'member' },
  ];
  const events = [
    { id: 5, club_id: 1 },
    { id: 6, club_id: 1 },
  ];
  const attachments = [{ id: 1, event_id: 5, club_id: 1, created_by: 20 }];

  const membershipRepo = {
    findMembership: async (clubId, userId) =>
      memberships.find((m) => m.club_id === clubId && m.user_id === userId) || null,
  };
  const eventRepo = {
    findById: async (clubId, eventId) => events.find((e) => e.id === eventId && e.club_id === clubId) || null,
  };
  const attachmentRepo = {
    create: jest.fn(async (attachment) => ({ id: 2, ...attachment })),
    listByEvent: jest.fn(async () => [{ id: 1, title: 'Venue contract' }]),
    findById: async (id) => attachments.find((a) => a.id === id) || null,
    remove: jest.fn(async () => {}),
  };
  return { service: createAttachmentService(attachmentRepo, eventRepo, membershipRepo), attachmentRepo };
}

const validLink = {
  clubId: 1,
  eventId: 5,
  userId: 20,
  title: '  Venue contract ',
  url: ' https://drive.google.com/file/d/abc123/view ',
  note: ' Sign by Friday ',
};

describe('addAttachment', () => {
  test('lets a member add a link with cleaned fields', async () => {
    const { service, attachmentRepo } = makeService();
    await service.addAttachment(validLink);
    expect(attachmentRepo.create).toHaveBeenCalledWith({
      eventId: 5,
      title: 'Venue contract',
      url: 'https://drive.google.com/file/d/abc123/view',
      note: 'Sign by Friday',
      createdBy: 20,
    });
  });

  test('treats the note as optional', async () => {
    const { service, attachmentRepo } = makeService();
    await service.addAttachment({ ...validLink, note: undefined });
    expect(attachmentRepo.create).toHaveBeenCalledWith(expect.objectContaining({ note: '' }));
  });

  test('rejects a javascript: link', async () => {
    const { service, attachmentRepo } = makeService();
    await expect(service.addAttachment({ ...validLink, url: 'javascript:alert(1)' })).rejects.toMatchObject({
      status: 400,
    });
    expect(attachmentRepo.create).not.toHaveBeenCalled();
  });

  test('rejects text that is not a link', async () => {
    const { service } = makeService();
    await expect(service.addAttachment({ ...validLink, url: 'not a link' })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects links that are not http or https', async () => {
    const { service } = makeService();
    await expect(service.addAttachment({ ...validLink, url: 'ftp://example.com/file' })).rejects.toMatchObject({
      status: 400,
    });
  });

  test('rejects a missing link', async () => {
    const { service } = makeService();
    await expect(service.addAttachment({ ...validLink, url: undefined })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects an empty title', async () => {
    const { service } = makeService();
    await expect(service.addAttachment({ ...validLink, title: '   ' })).rejects.toMatchObject({ status: 400 });
  });

  test('rejects a note over 500 characters', async () => {
    const { service } = makeService();
    await expect(service.addAttachment({ ...validLink, note: 'a'.repeat(501) })).rejects.toMatchObject({
      status: 400,
    });
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.addAttachment({ ...validLink, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.addAttachment({ ...validLink, eventId: 999 })).rejects.toMatchObject({ status: 404 });
  });
});

describe('listAttachments', () => {
  test('lets a member see the links', async () => {
    const { service } = makeService();
    const links = await service.listAttachments({ clubId: 1, eventId: 5, userId: 30 });
    expect(links).toHaveLength(1);
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.listAttachments({ clubId: 1, eventId: 5, userId: 99 })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('deleteAttachment', () => {
  const remove = { clubId: 1, eventId: 5, attachmentId: 1 };

  test('lets the person who added a link remove it', async () => {
    const { service, attachmentRepo } = makeService();
    await service.deleteAttachment({ ...remove, userId: 20 });
    expect(attachmentRepo.remove).toHaveBeenCalledWith(1);
  });

  test('lets an officer remove any link', async () => {
    const { service, attachmentRepo } = makeService();
    await service.deleteAttachment({ ...remove, userId: 10 });
    expect(attachmentRepo.remove).toHaveBeenCalledWith(1);
  });

  test('rejects a different member', async () => {
    const { service, attachmentRepo } = makeService();
    await expect(service.deleteAttachment({ ...remove, userId: 30 })).rejects.toMatchObject({ status: 403 });
    expect(attachmentRepo.remove).not.toHaveBeenCalled();
  });

  test('returns not found for a link that does not exist', async () => {
    const { service } = makeService();
    await expect(service.deleteAttachment({ ...remove, attachmentId: 999, userId: 10 })).rejects.toMatchObject({
      status: 404,
    });
  });

  test('returns not found when the link belongs to a different event', async () => {
    const { service, attachmentRepo } = makeService();
    await expect(service.deleteAttachment({ ...remove, eventId: 6, userId: 10 })).rejects.toMatchObject({
      status: 404,
    });
    expect(attachmentRepo.remove).not.toHaveBeenCalled();
  });
});