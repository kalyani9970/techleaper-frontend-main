import userLayoutHtml from './views/user-layout.html?raw';
import { initUserManagementEvents } from './views/user-management';
import userManagementHtml from './views/user-management.html?raw';

/**
 * Route Configuration & Template for Feature Module: User Management
 * Fully separates HTML layouts, HTML views, services, and JavaScript logic.
 */
export const userRoute = {
  path: '/users',
  protected: true,
  layout: (content) => userLayoutHtml.replace('{{content}}', content),
  view: () => userManagementHtml,
  initEvents: () => {
    initUserManagementEvents();
  },
};

export default userRoute;
