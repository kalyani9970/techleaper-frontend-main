import { logger } from '@core/services/loggingService';

/**
 * Enterprise User Management Service
 * Manages operator authorization records, session statuses, and scope permissions.
 * Persists to LocalStorage to ensure changes survive client reloads.
 */
class UserService {
  constructor() {
    this.storageKey = 'berp_users_registry';
    this._initializeRegistry();
  }

  /**
   * Return the list of all registered operators
   * @returns {Object[]}
   */
  getUsers() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (err) {
      logger.error('UserService', 'Failed to retrieve operator registry', err);
      return [];
    }
  }

  /**
   * Retrieve a single operator by their unique ID
   * @param {string} uid
   * @returns {Object|null}
   */
  getUserById(uid) {
    const users = this.getUsers();
    return users.find((u) => u.uid === uid) || null;
  }

  /**
   * Create and register a new operator account
   * @param {Object} userData
   * @returns {Object} The created user object
   */
  createUser(userData) {
    logger.info('UserService', 'Registering new operator account', userData);
    const users = this.getUsers();

    // Auto-generate UID (e.g. USR-004)
    const nextNum =
      users.reduce((max, u) => {
        const match = u.uid.match(/^USR-(\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          return num > max ? num : max;
        }
        return max;
      }, 0) + 1;

    const formattedUid = `USR-${String(nextNum).padStart(3, '0')}`;

    const newUser = {
      uid: formattedUid,
      username: userData.username.trim(),
      role: userData.role || 'Operator',
      scope: userData.scope || 'Read/Write',
      status: userData.status || 'Pending',
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    this._saveRegistry(users);
    return newUser;
  }

  /**
   * Update details of an existing operator account
   * @param {string} uid
   * @param {Object} updatedData
   * @returns {Object|null} The updated user object or null if not found
   */
  updateUser(uid, updatedData) {
    logger.info('UserService', `Modifying operator configuration: ${uid}`, updatedData);
    const users = this.getUsers();
    const index = users.findIndex((u) => u.uid === uid);

    if (index === -1) {
      logger.warn('UserService', `Target update operator UID not registered: ${uid}`);
      return null;
    }

    const updatedUser = {
      ...users[index],
      username: updatedData.username?.trim() || users[index].username,
      role: updatedData.role || users[index].role,
      scope: updatedData.scope || users[index].scope,
      status: updatedData.status || users[index].status,
      updatedAt: new Date().toISOString(),
    };

    users[index] = updatedUser;
    this._saveRegistry(users);
    return updatedUser;
  }

  /**
   * Terminate and remove an operator account from the system registry
   * @param {string} uid
   * @returns {boolean} True if successfully removed
   */
  deleteUser(uid) {
    logger.info('UserService', `De-registering operator account: ${uid}`);
    const users = this.getUsers();
    const filtered = users.filter((u) => u.uid !== uid);

    if (users.length === filtered.length) {
      logger.warn('UserService', `Failed deletion, UID not registered: ${uid}`);
      return false;
    }

    this._saveRegistry(filtered);
    return true;
  }

  /**
   * Helper to write registry state back to localStorage
   */
  _saveRegistry(users) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(users));
    } catch (err) {
      logger.error('UserService', 'Critical storage write failure updating operator records', err);
    }
  }

  /**
   * Initialize standard ERP operator records if registry is empty
   */
  _initializeRegistry() {
    try {
      if (!localStorage.getItem(this.storageKey)) {
        logger.info('UserService', 'Initializing fresh default operator registry database.');
        const defaultUsers = [
          {
            uid: 'USR-001',
            username: 'admin',
            role: 'Administrator',
            scope: 'Full (*/*)',
            status: 'Active',
            createdAt: new Date().toISOString(),
          },
          {
            uid: 'USR-002',
            username: 'operator_kishor',
            role: 'Operator',
            scope: 'Read/Write',
            status: 'Active',
            createdAt: new Date().toISOString(),
          },
          {
            uid: 'USR-003',
            username: 'manager_john',
            role: 'Manager',
            scope: 'Read/Write',
            status: 'Pending',
            createdAt: new Date().toISOString(),
          },
        ];
        this._saveRegistry(defaultUsers);
      }
    } catch (err) {
      logger.error('UserService', 'Failed initialization loop of system operators registry', err);
    }
  }
}

export const userService = new UserService();
export default userService;
