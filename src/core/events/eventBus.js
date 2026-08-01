/**
 * Centralized Application Event Broker (Pub/Sub Pattern)
 * Decouples modular feature layers by allowing asynchronous, type-safe communications.
 */
class EventBus {
  constructor() {
    this._listeners = {};
  }

  /**
   * Subscribe a callback to a specific global event
   * @param {string} event Name of the event to track
   * @param {Function} callback Handler function executed on publish
   * @returns {Function} Unsubscribe function to release references
   */
  subscribe(event, callback) {
    if (!this._listeners[event]) {
      this._listeners[event] = [];
    }
    this._listeners[event].push(callback);

    return () => {
      this._listeners[event] = this._listeners[event].filter((cb) => cb !== callback);
    };
  }

  /**
   * Publish/broadcast an event to all active subscribers
   * @param {string} event Name of the event to trigger
   * @param {any} data Optional payload object relayed to subscribers
   */
  publish(event, data) {
    if (!this._listeners[event]) return;
    this._listeners[event].forEach((callback) => {
      try {
        callback(data);
      } catch (err) {
        console.error(`[EventBus] Callback failure for event "${event}":`, err);
      }
    });
  }
}

export const eventBus = new EventBus();
export default eventBus;
