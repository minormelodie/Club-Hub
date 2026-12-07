// server/src/events/eventBus.js
// Observer pattern: code announces ("publishes") that something happened,
// and any number of observers that subscribed to that event name react.
// The publisher never needs to know who is listening, so new reactions
// (an email, a log line, a push notification) can be added without
// changing the code that announces the event.
function createEventBus() {
  const observers = new Map(); // event name -> list of observer functions

  return {
    // Returns a function that removes the subscription again.
    subscribe(eventName, observer) {
      if (typeof observer !== 'function') throw new TypeError('Observer must be a function');
      observers.set(eventName, [...(observers.get(eventName) || []), observer]);
      return () => {
        observers.set(
          eventName,
          (observers.get(eventName) || []).filter((existing) => existing !== observer)
        );
      };
    },

    // Runs every observer for the event. Each runs on its own, so one
    // failing never stops the others. Reports how many worked and failed.
    async publish(eventName, payload) {
      const list = observers.get(eventName) || [];
      const results = await Promise.allSettled(list.map(async (observer) => observer(payload)));
      const failed = results.filter((result) => result.status === 'rejected');
      failed.forEach((result) => console.error(`Observer for "${eventName}" failed:`, result.reason));
      return { delivered: results.length - failed.length, failed: failed.length };
    },
  };
}

module.exports = { createEventBus };