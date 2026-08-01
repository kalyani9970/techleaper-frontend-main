import { eventBus } from '@core/events/eventBus';
import { logger } from '@core/services/loggingService';
import { globalStore } from '@core/state/globalStore';

/**
 * Enterprise Authentication & Security Service
 * Coordinates user credentials tracking, JWT parsing, and role evaluations.
 */
class AuthService {
  constructor() {
    this._initializeSession();

    // Subscribe to EventBus 401 Unauthorized actions to automatically clean session
    eventBus.subscribe('auth:unauthorized', () => {
      logger.info('AuthService', 'Triggering automatic session wipe due to unauth event.');
      this.logout();
    });
  }

  /**
   * Attempt user login via API client
   */
  async login(username, password, apiCallFunc) {
  logger.info('AuthService', `Attempting login for user: ${username}`);
  try {
    const response = await apiCallFunc({ username, password });

    // The backend payload should include: response.token, response.user { id, username, companyId, role }
    sessionStorage.setItem('auth_token', response.token);
    sessionStorage.setItem('auth_user', JSON.stringify(response.user));

    globalStore.dispatch('AUTH:LOGIN_SUCCESS', { user: response.user });
    return response.user;
  } catch (error) {
    logger.error('AuthService', 'Login authentication routine failed', error);
    throw error;
  }
}

  /**
   * Clear user memory, wipe storage keys, and notify state engine
   */
  logout() {
    logger.info('AuthService', 'Logging out current user.');

    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_user');

    // Notify state manager
    globalStore.dispatch('AUTH:LOGOUT');

    // Announce globally (Router intercepts this to redirect user to login)
    eventBus.publish('auth:session_cleared');
  }

  /**
   * Read user session variables
   */
  isAuthenticated() {
    return globalStore.getState().isAuthenticated;
  }

  /**
   * Return verified role key
   */
  getUserRole() {
    const user = globalStore.getState().user;
    return user ? user.role : null;
  }

  /**
   * Check if active user role matches the required permission scope
   * @param {string[]} allowedRoles List of roles authorized to view the resource
   */
  hasAccess(allowedRoles = []) {
    if (allowedRoles.length === 0) return true;
    const currentRole = this.getUserRole();
    return allowedRoles.includes(currentRole);
  }

  /**
   * Parse storage variables during app boot phase
   */
  _initializeSession() {
    try {
      const token = sessionStorage.getItem('auth_token');
      const userRaw = sessionStorage.getItem('auth_user');

      if (token && userRaw) {
        const user = JSON.parse(userRaw);
        globalStore.dispatch('AUTH:LOGIN_SUCCESS', { user });
        logger.info(
          'AuthService',
          `Restored active user session for '${user.username}' from storage.`
        );
      }
    } catch (err) {
      logger.error('AuthService', 'Failed to recover active session from storage variables.', err);
      this.logout();
    }
  }
}

export const authService = new AuthService();
export default authService;
