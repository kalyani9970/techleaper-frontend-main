import { authService } from '@core/services/authService';
import { logger } from '@core/services/loggingService';

/**
 * Enterprise Hash-based Single Page Application (SPA) Router & Session Guard.
 *
 * DESIGN PATTERN EXPLANATION FOR FRESHERS:
 * - This class acts as the "Traffic Controller" of our web application.
 * - In a traditional website, clicking a link loads a whole new HTML page from the server.
 * - In this SPA, we do everything on a single page! We intercept URL changes (using # hashes)
 *   and dynamically inject different HTML views into a single container (`#app`) without reloading the page.
 */
class Router {
  constructor() {
    /**
     * @type {Object[]} registry database holding all registered feature routes
     */
    this.routes = [];

    /**
     * @type {HTMLElement|null} reference to the main mount element (usually <div id="app">)
     */
    this.appContainer = null;

    /**
     * @type {Object|null} keeps track of the currently active route object
     */
    this.currentRoute = null;

    /**
     * @type {Function|null} caches the active layout function to prevent redundant sidebar/topbar re-renders
     */
    this.currentLayout = null;
  }

  /**
   * Registers route configurations exposed by modular features.
   * Eliminates a single large routes file to prevent developer Git merge conflicts.
   *
   * @param {Object[]} routes - Array of route objects (e.g. { path, view, layout, protected, initEvents })
   */
  register(routes) {
    // Flatten arrays in case modules pass nested arrays, then merge with existing routes
    this.routes = [...this.routes, ...routes.flat()];
    logger.debug('Router', `Dynamic routes registry updated. Size: ${this.routes.length}`);
  }

  /**
   * Initializes the router. Sets the target container and starts listening to hash changes.
   */
  init() {
    // Locate the central container element where views will mount
    this.appContainer = document.getElementById('app');

    // Listen to session wipe events (e.g. from logout/unauth) to force redirect to login
    import('@core/events/eventBus').then(({ eventBus }) => {
      eventBus.subscribe('auth:session_cleared', () => {
        logger.info('Router', 'Session wipe signal received. Rerouting to authorization.');
        this.navigate('/login');
      });
    });

    // Listen to 'hashchange' events (e.g., when the URL changes from #/dashboard to #/users)
    window.addEventListener('hashchange', () => this.handleRouting());

    // Evaluate the route immediately on page load to display the correct initial view
    this.handleRouting();
  }

  /**
   * Programmatically change the page URL hash
   * @param {string} path - The new target location path (e.g. '/dashboard')
   */
  navigate(path) {
    window.location.hash = path;
  }

  /**
   * Matches the current browser hash path against our registered routes.
   * Supports dynamic path variables (e.g. `/users/:id` matches `#/users/USR-001`)
   * Supports URL query strings (e.g. `#/users?role=Operator` extracts `{ role: 'Operator' }`)
   *
   * @param {string} hashPath - The full URL hash path (e.g. '/users/USR-001?role=Operator')
   * @returns {Object|null} Match details including the matched route config, path params, and query params
   */
  matchRoute(hashPath) {
    // Step 1: Separate the path from the query parameters using '?'
    const [pathPart, queryPart] = hashPath.split('?');

    // Step 2: Parse the query string into a clean key-value object (e.g., ?role=Admin -> { role: 'Admin' })
    const query = {};
    if (queryPart) {
      const searchParams = new URLSearchParams(queryPart);
      for (const [key, value] of searchParams.entries()) {
        query[key] = value;
      }
    }

    // Step 3: Iterate through registered routes to find a matching path
    for (const route of this.routes) {
      /**
       * HOW DYNAMIC PATH MATCHING WORKS:
       * If a route path is '/users/:id', we need it to match '/users/USR-001'.
       * We accomplish this by turning the route path string into a Regular Expression (Regex)!
       */
      const routePathPattern = route.path
        // a) Escape standard regex special characters (like ., +, ?, ^, $, etc.) so they are treated as plain text
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        // b) Replace URL param placeholders (like :id or :uid) with a regex capture group ([^/]+) that matches any text except a slash
        .replace(/:[^\s/]+/g, '([^/]+)');

      // Create the regex. The '^' and '$' ensure it matches the full string, not just a substring.
      const regex = new RegExp(`^${routePathPattern}$`);
      const match = pathPart.match(regex);

      if (match) {
        // Step 4: Extract parameter names (e.g., from '/users/:id' we extract 'id')
        const paramNames = (route.path.match(/:[^\s/]+/g) || []).map((name) => name.slice(1));

        // Step 5: Map extracted parameter names to their matched values from the URL
        const params = {};
        paramNames.forEach((name, index) => {
          // match[0] is the whole matched path, matched variables start at index 1
          params[name] = decodeURIComponent(match[index + 1]);
        });

        // Return the matched route config along with extracted dynamic params & query params
        return { route, params, query };
      }
    }

    // No registered route matched the path
    return null;
  }

  /**
   * The core engine loop. Fired on URL hashchange. Matches routes, processes session guards,
   * updates the document title, executes previous route cleanups, and triggers rendering.
   */
  handleRouting() {
    // Get the current location hash (remove leading '#' and default to '/' if empty)
    const hash = window.location.hash.slice(1) || '/';
    logger.info('Router', `Evaluating location state target: "${hash}"`);

    // Match URL hash to registered routes
    let matchResult = this.matchRoute(hash);

    // If no route matched, fallback to the root path '/'
    if (!matchResult) {
      logger.warn('Router', `Route match failed for "${hash}". Executing root redirection.`);
      matchResult = this.matchRoute('/');
    }

    // Halt if even fallback is missing (failsafe safeguard)
    if (!matchResult) {
      logger.error('Router', 'Fallback route registration missing. Halted routing process.');
      return;
    }

    const { route, params, query } = matchResult;

    // Safety Authorization Check (Session Guard)
    if (route.protected && !authService.isAuthenticated()) {
      logger.warn('Router', `Intercepted access request to protected resource: "${hash}"`);
      this.navigate('/login');
      return;
    }

    // Redirect authenticated users away from credentials prompt directly to dashboard
    const pathOnly = hash.split('?')[0];
    if (pathOnly === '/login' && authService.isAuthenticated()) {
      logger.info('Router', 'User already holds authentic credentials. Auto-forwarding.');
      this.navigate('/dashboard');
      return;
    }

    // ROUTE CLEANUP LIFECYCLE HOOK:
    // If navigating away from an active route, trigger its cleanup method (if it exists).
    // This allows the outgoing page to clear intervals, set timeouts, and remove global event listeners,
    // which prevents memory leaks and duplicate execution bugs!
    if (this.currentRoute && typeof this.currentRoute.cleanup === 'function') {
      try {
        this.currentRoute.cleanup();
        logger.debug(
          'Router',
          `Cleaned up event handlers/resources for previous route "${this.currentRoute.path}".`
        );
      } catch (err) {
        logger.error(
          'Router',
          `Failure running cleanup on route "${this.currentRoute.path}":`,
          err
        );
      }
    }

    // Keep track of the active route
    this.currentRoute = route;

    // Dynamically update browser tab title
    if (route.title) {
      document.title = `${route.title} | B-ERP Enterprise`;
    } else {
      document.title = 'B-ERP Enterprise';
    }

    // Render the view to the DOM
    this.render(route, params, query);
  }

  /**
   * Dynamically mounts HTML templates and binds interactive JS events.
   * Incorporates a smart layout engine to prevent redundant rendering of identical layout structures.
   *
   * @param {Object} route - The target route configuration
   * @param {Object} params - Key-value pair of path params
   * @param {Object} query - Key-value pair of query string params
   */
  render(route, params = {}, query = {}) {
    if (!this.appContainer) {
      logger.error('Router', 'Root element #app was missing from rendering target.');
      return;
    }

    // Step 1: Render the dynamic HTML view template, passing params and query
    const viewHTML =
      typeof route.view === 'function' ? route.view(params, query) : route.view || '';

    // Step 2: Determine if we are changing layouts (e.g. from no-layout Login to MainLayout Dashboard)
    const activeLayoutChanged = this.currentLayout !== route.layout;

    if (route.layout) {
      if (activeLayoutChanged) {
        // The layout is fresh or has changed. Render the full layout structure with the view content inside it.
        this.appContainer.innerHTML = route.layout(viewHTML);
        this.currentLayout = route.layout;
      } else {
        // SMART LAYOUT PERSISTENCE:
        // The new page shares the EXACT same layout. We do NOT want to blow away the sidebar/topbar!
        // Doing so would reset scroll positions, reset sidebar submenu toggles, and cause visual blinking.
        // Instead, we target only the main content area inside the persistent layout shell!
        const contentMount =
          this.appContainer.querySelector('main') ||
          this.appContainer.querySelector('.container-fluid');
        if (contentMount) {
          contentMount.innerHTML = viewHTML;
        } else {
          // Fallback if no main content wrapper was found in the layout
          this.appContainer.innerHTML = route.layout(viewHTML);
        }
      }
    } else {
      // The page doesn't use a layout. Render the view directly into our root app container.
      this.appContainer.innerHTML = viewHTML;
      this.currentLayout = null;
    }

    // Step 3: Bind page-level event listeners (micro-animations, button clicks, form submissions)
    if (typeof route.initEvents === 'function') {
      try {
        route.initEvents(params, query);
        logger.debug('Router', `Dynamic route event handlers initialized for "${route.path}".`);
      } catch (err) {
        logger.error(
          'Router',
          `Critical failure binding event hooks on route "${route.path}":`,
          err
        );
      }
    }
  }
}

/**
 * ============================================================================
 * 📝 DUMMY ROUTE CONFIGURATION TEMPLATE (DEVELOPER REFERENCE)
 * ============================================================================
 * Use this exact template structure when registering new route configurations
 * in B-ERP. This demonstrates dynamic URL matching, query parameters, Layouts,
 * Title settings, Session guards, and Lifecycle handlers.
 *
 * const dummyUserProfileRoute = {
 *   // 1. Path Pattern (Supports variables prefixed with ":")
 *   path: '/operators/:id',
 *
 *   // 2. Tab Title (Automatically updates tab title on load)
 *   title: 'Operator profile',
 *
 *   // 3. Session Guard (Set true to restrict to authenticated operators)
 *   protected: true,
 *
 *   // 4. Layout Wrapper (Smart layout engine will cache and persist MainLayout)
 *   layout: MainLayout,
 *
 *   // 5. View HTML Template (Receives parsed path params and query params)
 *   view: (params, query) => {
 *     return `
 *       <div class="row g-4 fade-in">
 *         <div class="col-12">
 *           <h2>Operator Details: ${params.id}</h2>
 *           <p>Active Tab: ${query.tab || 'Overview'}</p>
 *           <p>Session Access Scope: ${query.scope || 'Read-Only'}</p>
 *         </div>
 *       </div>
 *     `;
 *   },
 *
 *   // 6. Component Mounting lifecycle hook (Binds event listeners)
 *   initEvents: (params, query) => {
 *     console.log(`Successfully mounted view for operator: ${params.id}`);
 *     console.log('URL Query details passed to presenter:', query);
 *   },
 *
 *   // 7. Component Unmounting lifecycle hook (Disposes active resources)
 *   cleanup: () => {
 *     console.log('Leaving operator view. Disposing active event handlers.');
 *   }
 * };
 */
export const fileManagementRoute = {
  path: '/file-management',
  protected: true,
  layout: MainLayout,
  component: FileManagementPage
};
export const router = new Router();
export default router;
