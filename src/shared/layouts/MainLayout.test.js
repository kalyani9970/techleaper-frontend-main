// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MainLayout, initLayoutEvents } from './MainLayout';
import { globalStore } from '@core/state/globalStore';
import { authService } from '@core/services/authService';
import { toast } from '@shared/components/toast/toast';

// 1. Mock External Services and State Managers
vi.mock('@core/services/authService', () => ({
  authService: {
    logout: vi.fn(),
    isAuthenticated: vi.fn(() => true),
  },
  default: {
    logout: vi.fn(),
    isAuthenticated: vi.fn(() => true),
  }
}));

vi.mock('@shared/components/toast/toast', () => ({
  toast: {
    show: vi.fn(),
  },
  default: {
    show: vi.fn(),
  }
}));

vi.mock('@core/state/globalStore', () => {
  class MockStore {
    constructor() {
      this.state = {
        sidebarCollapsed: false,
        activeNotificationsCount: 1,
      };
      this.listeners = [];
    }
    getState() {
      return this.state;
    }
    subscribe(listener) {
      this.listeners.push(listener);
      listener(this.state);
      return () => {
        this.listeners = this.listeners.filter((l) => l !== listener);
      };
    }
    dispatch(action, payload) {
      if (action === 'UI:TOGGLE_SIDEBAR') {
        this.state.sidebarCollapsed = !this.state.sidebarCollapsed;
      } else if (action === 'NOTIF:SET_COUNT') {
        this.state.activeNotificationsCount = payload;
      }
      this.listeners.forEach((listener) => listener(this.state));
    }
  }
  const storeInstance = new MockStore();
  return {
    globalStore: storeInstance,
    default: storeInstance,
  };
});

describe('MainLayout Component & Event Bindings', () => {
  let container;

  beforeEach(() => {
    // 2. Clear all mock histories
    vi.clearAllMocks();

    // 3. Reset location hash
    window.location.hash = '';

    // 4. Reset Mock Global Store state
    globalStore.state = {
      sidebarCollapsed: false,
      activeNotificationsCount: 1,
    };

    // 5. Mount MainLayout in JSDOM Document Body
    container = document.createElement('div');
    container.id = 'app';
    document.body.appendChild(container);

    const testContent = '<div id="test-view">Dashboard View Content</div>';
    container.innerHTML = MainLayout(testContent);

    // Mock bootstrap offcanvas for mobile auto-close helper
    window.bootstrap = {
      Offcanvas: {
        getInstance: vi.fn(() => ({
          hide: vi.fn(),
        })),
      },
    };
  });

  afterEach(() => {
    // 6. Clean up JSDOM Document Body
    document.body.removeChild(container);
    vi.restoreAllMocks();
  });

  it('should successfully compile layout HTML replacing dynamic content wrapper', () => {
    const viewContainer = document.getElementById('test-view');
    expect(viewContainer).not.toBeNull();
    expect(viewContainer.textContent).toBe('Dashboard View Content');
    expect(document.getElementById('app-layout-root')).not.toBeNull();
  });

  describe('initLayoutEvents Routing & Active State Highlights', () => {
    it('should highlight top-level dashboard menu item and expand/collapse correct panels', () => {
      // Set hash to dashboard route
      window.location.hash = '#/dashboard';
      initLayoutEvents();

      const dashboardItem = document.querySelector('.sidebar-item[data-route="/dashboard"] .nav-link');
      const employeesItem = document.querySelector('.sidebar-item[data-route="/employees"] .nav-link');

      expect(dashboardItem.classList.contains('active')).toBe(true);
      expect(dashboardItem.classList.contains('text-primary')).toBe(true);
      expect(employeesItem.classList.contains('active')).toBe(false);
      expect(employeesItem.classList.contains('text-secondary')).toBe(true);
    });

    it('should expand accordion container and highlight active nested submenu subroutes', () => {
      // Set hash to subroute departments
      window.location.hash = '#/employees/departments';
      initLayoutEvents();

      const employeesAccordionToggle = document.querySelector('.sidebar-item[data-route="/employees"] > a');
      const employeesSubmenu = document.getElementById('employees-submenu');
      const deptLink = document.querySelector('.sidebar-submenu-link[data-subroute="/employees/departments"]');
      const rolesLink = document.querySelector('.sidebar-submenu-link[data-subroute="/employees/roles"]');

      // Accordion should expand
      expect(employeesAccordionToggle.classList.contains('collapsed')).toBe(false);
      expect(employeesAccordionToggle.getAttribute('aria-expanded')).toBe('true');
      expect(employeesSubmenu.classList.contains('show')).toBe(true);

      // Link for current subroute should highlight
      expect(deptLink.classList.contains('text-primary')).toBe(true);
      expect(deptLink.classList.contains('active')).toBe(true);

      // Inactive link should stay secondary
      expect(rolesLink.classList.contains('text-secondary')).toBe(true);
      expect(rolesLink.classList.contains('text-primary')).toBe(false);
    });
  });

  describe('Interactive Event Handlers & Clicks', () => {
    beforeEach(() => {
      initLayoutEvents();
    });

    it('should invoke authService.logout on clicking logout button', async () => {
      const logoutBtn = document.getElementById('logout-btn');
      expect(logoutBtn).not.toBeNull();

      logoutBtn.click();

      // Small tick for async import mock inside layout events
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(authService.logout).toHaveBeenCalledTimes(1);
    });

    it('should trigger modular toasts on clicking topbar support buttons', async () => {
      const supportBtn = document.getElementById('topbar-support-btn');
      expect(supportBtn).not.toBeNull();

      supportBtn.click();

      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(toast.show).toHaveBeenCalledWith(
        'ERP Support Center',
        expect.stringContaining('support cluster'),
        'success'
      );
    });

    it('should trigger toasts on other interactive mock buttons', async () => {
      const helpBtn = document.getElementById('sidebar-help-btn');
      helpBtn.click();

      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(toast.show).toHaveBeenCalledWith(
        'Help & Documentation',
        expect.stringContaining('documentation portal'),
        'info'
      );
    });

    it('should clear search bar and trigger query toast when Enter is pressed with text', async () => {
      const searchInput = document.getElementById('topbar-search-input');
      expect(searchInput).not.toBeNull();

      searchInput.value = 'Sarah Henderson';
      
      // Dispatch keypress event
      const keypressEvent = new KeyboardEvent('keypress', { key: 'Enter' });
      searchInput.dispatchEvent(keypressEvent);

      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(toast.show).toHaveBeenCalledWith(
        'Index Querying',
        expect.stringContaining('Sarah Henderson'),
        'warning'
      );
      expect(searchInput.value).toBe('');
    });

    it('should auto-close offcanvas mobile drawers on clicking upcoming mock submenu routes', async () => {
      const rolesLink = document.querySelector('.sidebar-submenu-link[data-subroute="/employees/roles"]');
      expect(rolesLink).not.toBeNull();

      // Trigger offcanvas get instance mock verification
      rolesLink.click();

      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(window.bootstrap.Offcanvas.getInstance).toHaveBeenCalled();
      expect(toast.show).toHaveBeenCalledWith(
        'Modular Routing',
        expect.stringContaining('Roles & Access'),
        'warning'
      );
    });
  });

  describe('Reactive Global Store Subscriptions & Advanced Submenus', () => {
    beforeEach(() => {
      initLayoutEvents();
    });

    it('should toggle sidebar-collapsed class and auto-collapse open submenus on close, then restore active submenu on open', async () => {
      // Remount layout to prevent duplicate event listeners
      container.innerHTML = MainLayout('<div id="test-view">Dashboard View Content</div>');
      window.location.hash = '#/employees/departments';
      initLayoutEvents();

      const layoutRoot = document.getElementById('app-layout-root');
      const employeesSubmenu = document.getElementById('employees-submenu');
      const employeesAccordionToggle = document.querySelector('.sidebar-item[data-route="/employees"] > a');

      // Wait for the initLayoutEvents dynamic store import to settle
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(layoutRoot.classList.contains('sidebar-collapsed')).toBe(false);
      expect(employeesSubmenu.classList.contains('show')).toBe(true);
      expect(employeesAccordionToggle.classList.contains('collapsed')).toBe(false);

      // 1. Collapse Sidenav and verify that the open submenu is automatically collapsed
      window.innerWidth = 1200; // Desktop mode
      const toggleBtn = document.getElementById('sidebar-toggle-btn');
      toggleBtn.click();

      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(layoutRoot.classList.contains('sidebar-collapsed')).toBe(true);
      
      // Submenu should now be closed!
      expect(employeesSubmenu.classList.contains('show')).toBe(false);
      expect(employeesAccordionToggle.classList.contains('collapsed')).toBe(true);

      // 2. Expand Sidenav back and verify that the active subroute menu re-expands
      toggleBtn.click();
      
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(layoutRoot.classList.contains('sidebar-collapsed')).toBe(false);
      
      // Submenu should automatically re-expand!
      expect(employeesSubmenu.classList.contains('show')).toBe(true);
      expect(employeesAccordionToggle.classList.contains('collapsed')).toBe(false);
    });

    it('should automatically expand Sidenav when clicking on a collapsible trigger while Sidenav is collapsed', async () => {
      const layoutRoot = document.getElementById('app-layout-root');
      await new Promise((resolve) => setTimeout(resolve, 0));

      // 1. Force collapse the Sidenav
      window.innerWidth = 1200;
      const toggleBtn = document.getElementById('sidebar-toggle-btn');
      toggleBtn.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(layoutRoot.classList.contains('sidebar-collapsed')).toBe(true);

      // 2. Click a collapsible submenu trigger
      const employeesAccordionToggle = document.querySelector('.sidebar-item[data-route="/employees"] > a');
      employeesAccordionToggle.click();

      // Settle click handler dynamic store imports
      await new Promise((resolve) => setTimeout(resolve, 0));

      // Sidenav should have expanded!
      expect(layoutRoot.classList.contains('sidebar-collapsed')).toBe(false);
    });

    it('should show/hide notification badge dot in response to activeNotificationsCount updates', async () => {
      const notifDot = document.getElementById('notif-dot');

      // Settle the initLayoutEvents dynamic store import
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(notifDot.style.display).toBe('block');

      // Update state count directly via globalStore mock
      globalStore.dispatch('NOTIF:SET_COUNT', 0);
      expect(notifDot.style.display).toBe('none');

      // Update state count back to active
      globalStore.dispatch('NOTIF:SET_COUNT', 5);
      expect(notifDot.style.display).toBe('block');
    });
  });
});
