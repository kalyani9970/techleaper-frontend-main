import layoutHtml from './MainLayout.html?raw';

/**
 * Reusable Centralized Layout (Sidebar & Topbar) Component
 * Encapsulates responsive shells using pure Bootstrap 5.3 offcanvas and layouts,
 * and coordinates unified reactive triggers with GlobalStore.
 */
export function MainLayout(content) {
  return layoutHtml.replace('{{content}}', content);
}

export function initLayoutEvents() {
  // 1. Highlight Active Route in Sidebar and Auto-expand Bootstrap collapse
  const currentHash = window.location.hash.slice(1) || '/';

  // Find all sidebar items
  const menuItems = document.querySelectorAll('.sidebar-item');
  menuItems.forEach((item) => {
    const route = item.getAttribute('data-route');
    if (route) {
      const link = item.querySelector('.nav-link');
      const toggleLink = item.querySelector('[data-bs-toggle="collapse"]');
      const collapseContainer = item.querySelector('.collapse');

      // Direct match or parent match
      if (currentHash.startsWith(route) || (route === '/dashboard' && currentHash === '/')) {
        if (link) {
          link.classList.add('active', 'text-primary', 'fw-semibold');
          link.classList.remove('text-secondary');
        }
        if (toggleLink && collapseContainer) {
          toggleLink.classList.remove('collapsed');
          toggleLink.setAttribute('aria-expanded', 'true');
          collapseContainer.classList.add('show');
        }
      } else {
        if (link) {
          link.classList.remove('active', 'text-primary', 'fw-semibold');
          link.classList.add('text-secondary');
        }
        if (toggleLink && collapseContainer) {
          toggleLink.classList.add('collapsed');
          toggleLink.setAttribute('aria-expanded', 'false');
          collapseContainer.classList.remove('show');
        }
      }
    }
  });

  // Highlight specific active subroute link inside submenus (using Bootstrap classes)
  const submenuLinks = document.querySelectorAll('.sidebar-submenu-link');
  submenuLinks.forEach((subLink) => {
    const subRoute = subLink.getAttribute('data-subroute');
    if (
      subRoute &&
      (currentHash === subRoute ||
        (subRoute === '/employees' &&
          currentHash.startsWith('/employees') &&
          !currentHash.includes('/departments') &&
          !currentHash.includes('/roles')))
    ) {
      subLink.classList.remove('text-secondary');
      subLink.classList.add('text-primary', 'fw-bold', 'active');
    } else {
      subLink.classList.remove('text-primary', 'fw-bold', 'active');
      subLink.classList.add('text-secondary');
    }
  });

  // 2. Logout Action Binding
  document.getElementById('logout-btn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    const { authService } = await import('@core/services/authService');
    authService.logout();
  });

  // 3. Toast trigger for mock items in topbar/sidebar to ensure high interactive feel
  const registerMockToast = (elementId, title, message, type = 'info') => {
    document.getElementById(elementId)?.addEventListener('click', async (e) => {
      e.preventDefault();
      const { toast } = await import('@shared/components/toast/toast');
      toast.show(title, message, type);
    });
  };

  registerMockToast(
    'sidebar-help-btn',
    'Help & Documentation',
    'Accessing documentation portal. Search through articles.',
    'info'
  );
  registerMockToast(
    'topbar-support-btn',
    'ERP Support Center',
    'Contacting B-ERP support cluster. Quick tickets are open.',
    'success'
  );
  registerMockToast(
    'topbar-notifications-btn',
    'Alert Dashboard',
    'Loading real-time notification streams...',
    'info'
  );
  registerMockToast(
    'topbar-messages-btn',
    'Encrypted Conversations',
    'Connecting to secure chat threads...',
    'warning'
  );
  registerMockToast(
    'topbar-apps-btn',
    'Control Center Applications',
    'Launching multi-cluster panel overlays...',
    'info'
  );
  registerMockToast(
    'topbar-profile-btn',
    'Operator Authentication Profile',
    'Opening credentials status card...',
    'success'
  );

  // Search input feedback
  const searchInput = document.getElementById('topbar-search-input');
  searchInput?.addEventListener('keypress', async (e) => {
    if (e.key === 'Enter' && searchInput.value.trim()) {
      const { toast } = await import('@shared/components/toast/toast');
      toast.show(
        'Index Querying',
        `Querying registry database for: "${searchInput.value}"`,
        'warning'
      );
      searchInput.value = '';
    }
  });

  // Helper function to dynamically auto-close mobile offcanvas on link clicks
  const autoCloseOffcanvas = () => {
    const sidebarEl = document.getElementById('sidebarMenu');
    if (sidebarEl && window.bootstrap?.Offcanvas) {
      const bsOffcanvas = window.bootstrap.Offcanvas.getInstance(sidebarEl);
      bsOffcanvas?.hide();
    }
  };

  // 4. Connect sidebar sub-links for unlinked mock routes to toast
  const subLinksForToast = document.querySelectorAll('.sidebar-submenu-link');
  subLinksForToast.forEach((link) => {
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const titleName = link.textContent.trim() || 'Sub-Module';
      const { toast } = await import('@shared/components/toast/toast');
      autoCloseOffcanvas();
      toast.show(
        'Modular Routing',
        `Navigating to ${titleName} section. DB sync in progress...`,
        'warning'
      );
    });
  });

  // Also connect settings menu item to toast
  const settingsItem = document.querySelector('.sidebar-item[data-route="/settings"] > a');
  settingsItem?.addEventListener('click', async (e) => {
    e.preventDefault();
    autoCloseOffcanvas();
    const { toast } = await import('@shared/components/toast/toast');
    toast.show(
      'Modular Routing',
      'Navigating to Settings section. DB sync in progress...',
      'warning'
    );
  });

  // 5. Bind Hamburg Button Sidenav Open/Close Toggles
  document.getElementById('sidebar-toggle-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (window.innerWidth >= 992) {
      // On desktop screens: toggle collapsed width state reactively
      import('@core/state/globalStore').then(({ globalStore }) => {
        globalStore.dispatch('UI:TOGGLE_SIDEBAR');
      });
    } else {
      // On mobile screens (< 992px): toggle Bootstrap's offcanvas programmatically
      const sidebarEl = document.getElementById('sidebarMenu');
      if (sidebarEl && window.bootstrap?.Offcanvas) {
        let bsOffcanvas = window.bootstrap.Offcanvas.getInstance(sidebarEl);
        if (!bsOffcanvas) {
          bsOffcanvas = new window.bootstrap.Offcanvas(sidebarEl);
        }
        bsOffcanvas.toggle();
      }
    }
  });

  // Automatically expand sidebar when clicking on collapsible menus while sidebar is collapsed
  const collapseToggles = document.querySelectorAll('.sidebar-item [data-bs-toggle="collapse"]');
  collapseToggles.forEach((toggle) => {
    toggle.addEventListener('click', (e) => {
      if (window.innerWidth >= 992) {
        import('@core/state/globalStore').then(({ globalStore }) => {
          if (globalStore.getState().sidebarCollapsed) {
            // Expand the sidebar first
            globalStore.dispatch('UI:TOGGLE_SIDEBAR');
          }
        });
      }
    });
  });

  // 6. Connect reactive listeners to globalStore (Sidenav state & Notifications count)
  import('@core/state/globalStore').then(({ globalStore }) => {
    globalStore.subscribe((state) => {
      // Reactive Sidenav Desktop Collapsed Toggle
      const layoutRoot = document.getElementById('app-layout-root');
      if (layoutRoot) {
        if (state.sidebarCollapsed) {
          layoutRoot.classList.add('sidebar-collapsed');

          // Sidenav close that time icon close: collapse all open submenus
          const openCollapses = document.querySelectorAll('.sidebar-item .collapse.show');
          openCollapses.forEach((collapse) => {
            collapse.classList.remove('show');
            const toggle = collapse.parentElement?.querySelector('[data-bs-toggle="collapse"]');
            if (toggle) {
              toggle.classList.add('collapsed');
              toggle.setAttribute('aria-expanded', 'false');
            }
          });
        } else {
          layoutRoot.classList.remove('sidebar-collapsed');

          // Open that time sidenav open that menu: re-expand the submenu corresponding to the active route
          const currentHash = window.location.hash.slice(1) || '/';
          const menuItems = document.querySelectorAll('.sidebar-item');
          menuItems.forEach((item) => {
            const route = item.getAttribute('data-route');
            if (route && currentHash.startsWith(route)) {
              const toggleLink = item.querySelector('[data-bs-toggle="collapse"]');
              const collapseContainer = item.querySelector('.collapse');
              if (toggleLink && collapseContainer) {
                toggleLink.classList.remove('collapsed');
                toggleLink.setAttribute('aria-expanded', 'true');
                collapseContainer.classList.add('show');
              }
            }
          });
        }
      }

      // Reactive Notification dot visibility
      const count =
        state.activeNotificationsCount !== undefined ? state.activeNotificationsCount : 1;
      const notifDot = document.getElementById('notif-dot');
      if (notifDot) {
        notifDot.style.display = count > 0 ? 'block' : 'none';
      }
    });
  });
}
