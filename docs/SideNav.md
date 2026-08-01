# 🧭 B-ERP SideNav & MainLayout Integration Guide

Welcome to the B-ERP frontend team! This document is a **step-by-step developer guide** designed specifically for freshers. It explains how to understand, use, and extend our persistent SideNav (Sidebar Navigation) and the centralized `MainLayout` shell.

Our application uses a modern **Single Page Application (SPA)** architecture styled with **pure Bootstrap 5.3**. Read this guide to learn how to add menus, configure routes, and ensure beautiful active-state highlighting without breaks or glitches.

---

## 🏗️ Architecture & How It Works

Before you start writing code, let’s look at how the Sidebar, Topbar, and Router work together to deliver a premium user experience.

```mermaid
graph TD
    A[Browser Hash Change: e.g., #/employees] --> B[SPA Router: router.js]
    B --> C{Shares same Layout?}
    C -- Yes (MainLayout) --> D[Smart Layout Engine: Keeps SideNav & Topbar intact]
    C -- No (e.g. Login) --> E[Full Shell Re-render: Renders new layout]
    D --> F[Inject view HTML into <main> tag]
    F --> G[Run Page initEvents]
    G --> H[initLayoutEvents: Highlights Active Sidebar Link & Expands Collapses]
```

### 1. The Dynamic Layout Files
Instead of writing the sidebar code on every single page, we isolate the sidebar and topbar structure in a single, reusable shell located under `src/shared/layouts/`:
*   [MainLayout.html](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.html): Contains the pure HTML structure for the Sidebar and Topbar.
*   [MainLayout.js](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.js): Contains the JavaScript module that loads the HTML template, replaces the `{{content}}` placeholder, and registers layout event listeners.

### 2. Smart Layout Persistence (Zero Blinking)
Our Single Page Application (SPA) Router ([router.js](file:///c:/kishor/projects/B-ERP/frontend/src/core/router/router.js)) features a **Smart Layout Engine**. 
If you navigate from page `A` to page `B` and both use `MainLayout`:
1.  The router **does not** re-render the sidebar or topbar.
2.  It preserves all sidebar scroll positions, active menu clicks, and input fields.
3.  It only targets and swap out the HTML inside the `<main>` tag.
4.  This prevents the page from flickering or blinking during transitions!

---

## 🔍 Anatomy of a Sidebar Item

All sidebar menus are defined as list items (`<li>`) in [MainLayout.html](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.html). To ensure automatic active-state highlighting, we use metadata attributes:

```html
<!-- Simple Sidebar Link -->
<li class="nav-item mb-1 sidebar-item" data-route="/dashboard">
  <a class="nav-link d-flex align-items-center gap-2 rounded text-secondary" href="#/dashboard">
    <i class="bi bi-grid fs-5"></i>
    <span>Dashboard</span>
  </a>
</li>
```

Key attributes you need to know:
*   `class="sidebar-item"`: Crucial class. The JavaScript engine uses this class to locate all sidebar items.
*   `data-route="/dashboard"`: Tells the router which URL hash pattern should trigger the highlight state of this specific item.
*   `href="#/dashboard"`: The actual target browser hash.
*   `class="text-secondary"`: Default inactive link color. The layout engine will automatically change this to `text-primary fw-semibold active` when active.

---

## 🛠️ Step-by-Step Practical Guides

Follow these step-by-step tasks to customize the navigation pane.

---

### Step 1: Adding a New Top-Level Sidebar Item

Let's say you want to add a top-level **"Analytics"** link directly on the sidebar.

1.  Open the [MainLayout.html](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.html) file.
2.  Locate the main `<ul>` sidebar menu container.
3.  Paste the following HTML code block where you want the link to appear (e.g., right below the *Dashboard* item):

```html
<!-- Analytics Top-Level Item -->
<li class="nav-item mb-1 sidebar-item" data-route="/analytics">
  <a
    class="nav-link d-flex align-items-center gap-2 rounded text-secondary"
    href="#/analytics"
  >
    <i class="bi bi-bar-chart-line fs-5"></i>
    <span>Analytics</span>
  </a>
</li>
```

> [!NOTE]
> We use standard **Bootstrap Icons** (`bi bi-bar-chart-line`) for the icon element. You can find more icons in the Bootstrap Icons directory if needed.

---

### Step 2: Adding a Sidebar Section with Collapsible Submenus

If you need a parent heading with multiple subpages (like the "Employee" or "CRM" section), use the Bootstrap Collapse module.

1.  Open [MainLayout.html](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.html).
2.  Add a `<li>` container with the class `sidebar-item` and set its `data-route` to the parent folder path prefix:

```html
<!-- Inventory Collapsible Section -->
<li class="nav-item mb-1 sidebar-item" data-route="/inventory">
  <a
    class="nav-link d-flex align-items-center justify-content-between text-secondary collapsed"
    data-bs-toggle="collapse"
    href="#inventory-submenu"
    role="button"
    aria-expanded="false"
    aria-controls="inventory-submenu"
  >
    <div class="d-flex align-items-center gap-2">
      <i class="bi bi-box-seam fs-5"></i>
      <span>Inventory</span>
    </div>
    <!-- Interactive arrow icon -->
    <i class="bi bi-chevron-down ms-auto small submenu-arrow text-muted"></i>
  </a>

  <!-- Collapsible Submenu Container -->
  <div class="collapse" id="inventory-submenu">
    <ul class="btn-toggle-nav list-unstyled fw-normal pb-1 small ps-4 ms-2 border-start border-secondary-subtle">
      <li>
        <a
          href="#/inventory"
          class="nav-link text-secondary rounded py-1 px-3 sidebar-submenu-link"
          data-subroute="/inventory"
        >
          Stock Level
        </a>
      </li>
      <li>
        <a
          href="#/inventory/suppliers"
          class="nav-link text-secondary rounded py-1 px-3 sidebar-submenu-link"
          data-subroute="/inventory/suppliers"
        >
          Suppliers
        </a>
      </li>
    </ul>
  </div>
</li>
```

> [!IMPORTANT]
> Make sure the ID of the collapsible container (`id="inventory-submenu"`) matches the anchor's `href="#inventory-submenu"` and `aria-controls="inventory-submenu"`. If they don't match, Bootstrap won't be able to open or close the menu!

---

### Step 3: Registering the Route in the SPA Router

Now that the HTML structure is added, you need to create the corresponding route config so that the router understands what to render when a user clicks your link.

1.  Create or open your feature entry file, for example, `src/features/inventory/index.js`.
2.  Define and export your route configurations using this standardized structure:

```javascript
import { MainLayout, initLayoutEvents } from '@shared/layouts/MainLayout';

export const stockLevelRoute = {
  path: '/inventory',
  title: 'Stock Management',
  protected: true, // Requires user to be logged in
  layout: MainLayout, // Wraps inside Sidebar and Topbar
  view: () => `
    <div class="row g-4 fade-in">
      <div class="col-12">
        <h1 class="h2 fw-bold text-dark mb-1">Stock Levels</h1>
        <p class="text-muted small">Real-time inventory item records</p>
      </div>
      <!-- Add your stock table or dashboard cards here -->
    </div>
  `,
  initEvents: () => {
    // ⚠️ CRITICAL STEP: Always call this!
    // It triggers active sidebar highlights, expands menu groups, and binds interactive actions.
    initLayoutEvents();

    // Bind page-specific event handlers here
    console.log("Stock levels page initialized!");
  }
};

export const suppliersRoute = {
  path: '/inventory/suppliers',
  title: 'Suppliers Directory',
  protected: true,
  layout: MainLayout,
  view: () => `
    <div class="row g-4 fade-in">
      <div class="col-12">
        <h1 class="h2 fw-bold text-dark mb-1">Suppliers</h1>
        <p class="text-muted small">Vendor directory & contact information</p>
      </div>
    </div>
  `,
  initEvents: () => {
    initLayoutEvents();
  }
};
```

3.  Register these routes in your main application entrypoint (usually `src/main.js`):

```javascript
import router from '@core/router/router';
import { stockLevelRoute, suppliersRoute } from './features/inventory/index.js';

// Register routes
router.register([
  stockLevelRoute,
  suppliersRoute
]);
```

---

### Step 4: Binding Temporary Click Notifications (Mock Views)

If you are developing a menu button but the underlying backend/database tables are not ready yet, you can configure the item to display a beautiful interactive **Toast notification** instead of throwing a blank screen error.

1.  Open [MainLayout.js](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.js).
2.  Add a `registerMockToast` call inside `initLayoutEvents()`. Give it your link element's ID:

```javascript
// Register click feedback for incomplete / upcoming features
registerMockToast(
  'sidebar-analytics-btn',
  'Advanced Business Analytics',
  'Analyzing Q3 data registers. Dynamic metric summaries are compiling...',
  'warning' // Toast style type ('info' | 'success' | 'warning' | 'danger')
);
```

3.  In [MainLayout.html](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.html), assign that ID to your link:

```html
<a href="javascript:void(0)" id="sidebar-analytics-btn" class="nav-link text-secondary ...">
```

---

## 🎨 Best Practices for Premium Design

To keep the B-ERP application look and feel state of the art:
1.  **Never Hardcode Colors**: Do not add custom styles like `style="color: blue"` or use raw hex codes in markup. Stick strictly to Bootstrap utility classes (e.g., `text-primary`, `text-secondary`, `text-danger`).
2.  **Maintain Font Styles**:
    *   Use the Outfit font (`font-heading`) for headings.
    *   Use the Inter font (`font-body`) for tables, lists, text, and descriptions.
3.  **Always Leverage Micro-Animations**: When rendering a dynamic view container, make sure the root div of your template has the `.fade-in` or `.slide-up` CSS classes (pre-built inside [style.css](file:///c:/kishor/projects/B-ERP/frontend/src/style.css)):
    ```html
    <div class="row g-4 fade-in"> ... </div>
    ```
4.  **Responsive Testing**:
    *   On wide desktops, the sidebar stays **fixed** at `270px` width.
    *   On tablet and mobile viewports (widths `< 992px`), the sidebar turns into a standard **Bootstrap Offcanvas drawer** that flies in from the left when clicking the hamburger toggle.
    *   Ensure any new elements look balanced on both screen styles.

---

## 🛠️ Troubleshooting Common Issues

### 🔴 Issue 1: My sidebar item does not highlight when I navigate to its route.
*   **Fix**: Check if you have defined a matching `data-route` attribute on your `<li>` in [MainLayout.html](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.html).
*   **Fix**: Verify that the browser location hash (e.g., `#/inventory`) matches the value of `data-route` exactly.
*   **Fix**: Check if you forgot to call `initLayoutEvents()` inside the route's `initEvents()` method.

### 🔴 Issue 2: Clicking a submenu link highlights the active page, but the dropdown menu accordion closes automatically!
*   **Fix**: Make sure the parent `<li>` element has the correct `data-route` (e.g., `data-route="/inventory"`). The highlighter engine reads `data-route` to know which parent accordion to expand (`show`) when a child hash matching that prefix is loaded.

### 🔴 Issue 3: Clicking a sidebar link on mobile viewports doesn't close the offcanvas drawer.
*   **Fix**: Submenu link clicks are intercepted by the `autoCloseOffcanvas()` helper. Ensure the submenu link has the class `sidebar-submenu-link` for standard routes, or that you call the helper in your click handlers.

---

*Need help or ran into an unexpected bug? Ask a senior engineer or run the `/grill-me` slash command to align on any design system questions!*
