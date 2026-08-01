import { logger } from '@core/services/loggingService';

/**
 * Enterprise Reactive Global State Manager (Vanilla JS Redux/Pinia adaptation)
 * Ensures a single source of truth, unidirectional data flow, and element reactivity.
 */
class GlobalStore {
  constructor() {
    // Hidden private store state
    this._state = {
      user: null,
      isAuthenticated: false,
      sidebarCollapsed: false,
      activeNotificationsCount: 0,
      systemStatus: 'ONLINE',
    };

    // Subscribed update listeners
    this.listeners = [];
  }

  /**
   * Return a read-only deep-freeze reference to the active state (prevents direct mutations)
   */
  getState() {
    return Object.freeze({ ...this._state });
  }

  /**
   * Subscribe a component update render trigger to state changes
   * @param {Function} listener Function that executes when state updates
   * @returns {Function} Unsubscribe function to prevent event memory leaks
   */
  subscribe(listener) {
    this.listeners.push(listener);
    logger.debug('GlobalStore', 'Registered reactive UI listener');

    // Instantly invoke listener to feed it the baseline state values
    try {
      listener(this.getState());
    } catch (err) {
      logger.error('GlobalStore', 'Error invoking initial state rendering', err);
    }

    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
      logger.debug('GlobalStore', 'Removed reactive UI listener');
    };
  }

  /**
   * Mutate the state using strict action dispatches
   * @param {string} action The name of the mutating action
   * @param {Object} payload The mutations/data details
   */
  dispatch(action, payload) {
    logger.info('GlobalStore', `Dispatch Action: ${action}`, payload);

    // Construct proposed next state using deep cloning representation
    const nextState = { ...this._state };

    switch (action) {
      case 'AUTH:LOGIN_SUCCESS':
        nextState.user = payload.user;
        nextState.isAuthenticated = true;
        break;
      case 'AUTH:LOGOUT':
        nextState.user = null;
        nextState.isAuthenticated = false;
        break;
      case 'UI:TOGGLE_SIDEBAR':
        nextState.sidebarCollapsed = !nextState.sidebarCollapsed;
        break;
      case 'NOTIF:SET_COUNT':
        nextState.activeNotificationsCount = payload;
        break;
      case 'SYSTEM:SET_STATUS':
        nextState.systemStatus = payload;
        break;
      default:
        logger.warn('GlobalStore', `Unmatched mutating state action '${action}' ignored.`);
        return;
    }

    // Apply immutable shifts
    this._state = nextState;

    // Direct notification loops
    this._notifySubscribers();
  }

  /**
   * Broadcast state changes to all subscribers
   */
  _notifySubscribers() {
    const frozenState = this.getState();
    this.listeners.forEach((listener) => {
      try {
        listener(frozenState);
      } catch (error) {
        logger.error('GlobalStore', 'Failed to dispatch reactive UI state updates.', error);
      }
    });
  }
}

export const globalStore = new GlobalStore();
export default globalStore;
