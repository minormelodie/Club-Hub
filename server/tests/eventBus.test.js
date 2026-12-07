// server/tests/eventBus.test.js
const { createEventBus } = require('../src/events/eventBus');

describe('eventBus', () => {
  let errorSpy;
  beforeEach(() => {
    // Failing observers log errors on purpose; keep the test output quiet.
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => errorSpy.mockRestore());

  test('calls every observer with the payload', async () => {
    const bus = createEventBus();
    const first = jest.fn();
    const second = jest.fn();
    bus.subscribe('task.dueSoon', first);
    bus.subscribe('task.dueSoon', second);
    await bus.publish('task.dueSoon', { taskId: 1 });
    expect(first).toHaveBeenCalledWith({ taskId: 1 });
    expect(second).toHaveBeenCalledWith({ taskId: 1 });
  });

  test('reports how many observers ran', async () => {
    const bus = createEventBus();
    bus.subscribe('task.dueSoon', jest.fn());
    bus.subscribe('task.dueSoon', jest.fn());
    expect(await bus.publish('task.dueSoon', {})).toEqual({ delivered: 2, failed: 0 });
  });

  test('keeps going when one observer fails, and counts the failure', async () => {
    const bus = createEventBus();
    const bad = jest.fn(async () => {
      throw new Error('boom');
    });
    const good = jest.fn();
    bus.subscribe('task.dueSoon', bad);
    bus.subscribe('task.dueSoon', good);
    const result = await bus.publish('task.dueSoon', {});
    expect(good).toHaveBeenCalled();
    expect(result).toEqual({ delivered: 1, failed: 1 });
    expect(errorSpy).toHaveBeenCalled();
  });

  test('handles an observer that throws right away instead of returning a promise', async () => {
    const bus = createEventBus();
    bus.subscribe('task.dueSoon', () => {
      throw new Error('sync boom');
    });
    expect(await bus.publish('task.dueSoon', {})).toEqual({ delivered: 0, failed: 1 });
  });

  test('only calls observers of the matching event', async () => {
    const bus = createEventBus();
    const other = jest.fn();
    bus.subscribe('task.assigned', other);
    await bus.publish('task.dueSoon', {});
    expect(other).not.toHaveBeenCalled();
  });

  test('stops calling an observer after it unsubscribes', async () => {
    const bus = createEventBus();
    const observer = jest.fn();
    const unsubscribe = bus.subscribe('task.dueSoon', observer);
    unsubscribe();
    const result = await bus.publish('task.dueSoon', {});
    expect(observer).not.toHaveBeenCalled();
    expect(result.delivered).toBe(0);
  });

  test('publishing with no observers delivers to nobody', async () => {
    const bus = createEventBus();
    expect(await bus.publish('task.dueSoon', {})).toEqual({ delivered: 0, failed: 0 });
  });

  test('rejects an observer that is not a function', () => {
    const bus = createEventBus();
    expect(() => bus.subscribe('task.dueSoon', 'nope')).toThrow(TypeError);
  });
});