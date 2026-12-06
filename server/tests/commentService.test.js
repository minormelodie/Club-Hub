// server/tests/commentService.test.js
// Uses fake in-memory repositories, so no database is needed.
const { createCommentService } = require('../src/services/commentService');

// Club 1: user 10 is the officer; users 20 and 30 are members.
// Events 5 and 6 are in club 1. Task 7 is on event 5, task 8 is on event 6.
// Comment 1 is on event 5, written by user 20.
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
  const tasks = [
    { id: 7, event_id: 5, club_id: 1 },
    { id: 8, event_id: 6, club_id: 1 },
  ];
  const comments = [{ id: 1, event_id: 5, club_id: 1, author_id: 20 }];

  const membershipRepo = {
    findMembership: async (clubId, userId) =>
      memberships.find((m) => m.club_id === clubId && m.user_id === userId) || null,
  };
  const eventRepo = {
    findById: async (clubId, eventId) => events.find((e) => e.id === eventId && e.club_id === clubId) || null,
  };
  const taskRepo = {
    findById: async (id) => tasks.find((t) => t.id === id) || null,
  };
  const commentRepo = {
    create: jest.fn(async (comment) => ({ id: 2, ...comment })),
    list: jest.fn(async () => [{ id: 1, body: 'First!' }]),
    findById: async (id) => comments.find((c) => c.id === id) || null,
    remove: jest.fn(async () => {}),
  };
  return {
    service: createCommentService(commentRepo, eventRepo, taskRepo, membershipRepo),
    commentRepo,
  };
}

const newComment = { clubId: 1, eventId: 5, userId: 20, body: '  Looks great  ' };

describe('addComment', () => {
  test('lets a member comment on an event, with the text trimmed', async () => {
    const { service, commentRepo } = makeService();
    await service.addComment(newComment);
    expect(commentRepo.create).toHaveBeenCalledWith({
      eventId: 5,
      taskId: null,
      body: 'Looks great',
      authorId: 20,
    });
  });

  test('lets a member comment on a task of the event', async () => {
    const { service, commentRepo } = makeService();
    await service.addComment({ ...newComment, taskId: 7 });
    expect(commentRepo.create).toHaveBeenCalledWith(expect.objectContaining({ eventId: 5, taskId: 7 }));
  });

  test('rejects an empty comment', async () => {
    const { service, commentRepo } = makeService();
    await expect(service.addComment({ ...newComment, body: '   ' })).rejects.toMatchObject({ status: 400 });
    expect(commentRepo.create).not.toHaveBeenCalled();
  });

  test('rejects a comment over 1000 characters', async () => {
    const { service } = makeService();
    await expect(service.addComment({ ...newComment, body: 'a'.repeat(1001) })).rejects.toMatchObject({
      status: 400,
    });
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.addComment({ ...newComment, userId: 99 })).rejects.toMatchObject({ status: 404 });
  });

  test('returns not found for an event that does not exist', async () => {
    const { service } = makeService();
    await expect(service.addComment({ ...newComment, eventId: 999 })).rejects.toMatchObject({ status: 404 });
  });

  test('rejects a task that belongs to a different event', async () => {
    const { service, commentRepo } = makeService();
    await expect(service.addComment({ ...newComment, taskId: 8 })).rejects.toMatchObject({ status: 404 });
    expect(commentRepo.create).not.toHaveBeenCalled();
  });

  test('rejects a task that does not exist', async () => {
    const { service } = makeService();
    await expect(service.addComment({ ...newComment, taskId: 999 })).rejects.toMatchObject({ status: 404 });
  });

  test('rejects a task id that is not a valid number', async () => {
    const { service } = makeService();
    await expect(service.addComment({ ...newComment, taskId: 'abc' })).rejects.toMatchObject({ status: 400 });
  });
});

describe('listComments', () => {
  test('lets a member see the event comments', async () => {
    const { service, commentRepo } = makeService();
    const comments = await service.listComments({ clubId: 1, eventId: 5, userId: 30 });
    expect(comments).toHaveLength(1);
    expect(commentRepo.list).toHaveBeenCalledWith(5, null);
  });

  test('lets a member see one task\'s comments', async () => {
    const { service, commentRepo } = makeService();
    await service.listComments({ clubId: 1, eventId: 5, userId: 30, taskId: 7 });
    expect(commentRepo.list).toHaveBeenCalledWith(5, 7);
  });

  test('rejects someone who is not in the club', async () => {
    const { service } = makeService();
    await expect(service.listComments({ clubId: 1, eventId: 5, userId: 99 })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('deleteComment', () => {
  const target = { clubId: 1, eventId: 5, commentId: 1 };

  test('lets the author delete their own comment', async () => {
    const { service, commentRepo } = makeService();
    await service.deleteComment({ ...target, userId: 20 });
    expect(commentRepo.remove).toHaveBeenCalledWith(1);
  });

  test('lets an officer delete any comment', async () => {
    const { service, commentRepo } = makeService();
    await service.deleteComment({ ...target, userId: 10 });
    expect(commentRepo.remove).toHaveBeenCalledWith(1);
  });

  test('rejects a different member', async () => {
    const { service, commentRepo } = makeService();
    await expect(service.deleteComment({ ...target, userId: 30 })).rejects.toMatchObject({ status: 403 });
    expect(commentRepo.remove).not.toHaveBeenCalled();
  });

  test('returns not found for a comment that does not exist', async () => {
    const { service } = makeService();
    await expect(service.deleteComment({ ...target, commentId: 999, userId: 10 })).rejects.toMatchObject({
      status: 404,
    });
  });

  test('returns not found when the comment belongs to a different event', async () => {
    const { service, commentRepo } = makeService();
    await expect(service.deleteComment({ ...target, eventId: 6, userId: 10 })).rejects.toMatchObject({
      status: 404,
    });
    expect(commentRepo.remove).not.toHaveBeenCalled();
  });
});