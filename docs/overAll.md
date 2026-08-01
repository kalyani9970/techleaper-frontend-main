# 🌐 B-ERP Enterprise Single Page Application (SPA) Architecture Manual

Welcome to the B-ERP Core Engineering Team! This document is the **Overall Project Structure Manual** designed specifically for onboarding junior developers and freshers. 

Our application is built as a highly optimized, high-performance **Single Page Application (SPA)** using **pure Vanilla JavaScript**, **HTML5 templates**, and **Bootstrap 5.3**—all orchestrated and compiled by **Vite**. This guide outlines how the application boots up, how directories are structured, and the architectural principles that govern our codebase.

---

## 🏗️ Core Architectural Design Principles

To maintain a premium, stable, and highly-scalable enterprise platform, we enforce three core design patterns:

### 1. Zero Giant Config Files (No Git Merge Conflicts)
Traditional SPAs register all routes and states in single, massive global configuration files. In a large team, this leads to frequent Git merge conflicts! 
In B-ERP, we utilize **Dynamic Registration**:
*   Each feature folder (e.g., `features/user-management`) exports its own isolated route configuration.
*   Upon application boot, these configurations are registered dynamically with the central routing engine.

### 2. Angular-Inspired Separation of Concerns
Every layout and complex component is split into distinct files mimicking Angular’s clean separation:
*   **`.html` Files**: Houses standard, semantic markup styled strictly with Bootstrap classes.
*   **`.js` Files**: Houses JavaScript class/module controllers that import raw HTML, compile variables, bind event listeners, and export lifecycle methods.

### 3. Smart Layout Persistence (Zero Blinking)
Our central Single Page Application router caches page layout structures. When navigating between two pages that share the same master layout (e.g., Dashboard to Employees), only the content within the `<main>` tag is updated. The Sidebar Navigation and Topbar are preserved in the DOM, keeping the application fast, responsive, and completely flicker-free.

---

## 🚀 Application Boot Sequence

When a user visits B-ERP in their browser, the following boot sequence takes place under the hood:

```mermaid
sequenceDiagram
    autonumber
    actor User as Web Browser
    participant Index as index.html
    participant Main as main.js
    participant Toast as toast.js
    participant Router as router.js

    User->>Index: Loads initial page
    Index->>Main: Load script & fire DOMContentLoaded event
    activate Main
    Main->>Toast: Call toast._ensureContainer() (Initialize notifications container)
    Main->>Router: Call router.register([Routes...]) (Register dynamic feature routes)
    Main->>Router: Call router.init() (Initialize hashchange listeners)
    activate Router
    Router->>Router: Call handleRouting() (Parse active hash, check auth guard, render view)
    deactivate Router
    Main-->>User: App Boot Completed (Page fully operational)
    deactivate Main
```

### Detailed Boot Steps (from [main.js](file:///c:/kishor/projects/B-ERP/frontend/src/main.js)):
1.  **Bootloader Trigger**: The browser finishes loading the DOM and fires the `DOMContentLoaded` event, which triggers the central `bootstrap()` orchestrator.
2.  **Notification Overlay Setup**: The bootloader invokes `toast._ensureContainer()` to inject the global notification wrapper into the document body.
3.  **Dynamic Route Registration**: Dynamic route configurations are imported from individual business modules (`auth`, `dashboard`, `user-management`) and registered in the `router` registry via `router.register()`.
4.  **Router Initialization**: The bootloader calls `router.init()`, which attaches the dynamic hash-change listeners (`window.addEventListener('hashchange')`) and immediately runs the active route matching engine.

---

## 📁 Project Directory Walkthrough

Here is the complete blueprint of the B-ERP frontend repository structure:

```text
B-ERP/frontend/
├── dist/                      # 📦 Compiled production package (HTML/CSS/JS bundles)
│
├── docs/                      # 📖 Step-by-Step Developer Guides
│   ├── SideNav.md             # Guide: Sidebar & MainLayout operations
│   ├── project.md             # Guide: Setup & Terminal commands
│   ├── loggingService.md      # Guide: Tiered logs & remote telemetry
│   └── overAll.md             # Guide: Global Architecture & Bootloader (This file!)
│
├── src/                       # 💻 Application Source Code
│   │
│   ├── core/                  # 🧠 Application Brain (Framework Engines & Services)
│   │   ├── api/               # API clients, interceptors, and Axios/Fetch setups
│   │   ├── events/            # Custom Pub/Sub EventBus for cross-component signaling
│   │   │   └── eventBus.js    # Decoupled global event listener trigger
│   │   ├── router/            # Central SPA Routing engine
│   │   │   └── router.js      # Session guards, regex matches, smart re-renders
│   │   ├── services/          # Central business services (Auth, Logging)
│   │   │   ├── authService.js # Local storage tokens, authentication checks
│   │   │   └── loggingService.js # Custom log levels & background sendBeacon
│   │   └── state/             # Global Reactive State management
│   │       └── globalStore.js # State triggers, state reducers, UI states
│   │
│   ├── features/              # ⚙️ Independent Business Modules (Pages & Subpages)
│   │   ├── auth/              # Login, credentials prompt, session creation
│   │   ├── dashboard/         # Executive overview charts and statistics tables
│   │   └── user-management/   # Operator profiles, permission scopes
│   │
│   ├── shared/                # 🧩 Shared Lego blocks (Zero knowledge of page routers)
│   │   ├── components/        # Stateless atomic components (Toasts, Badges)
│   │   ├── constants/         # Global static variables and dictionaries
│   │   ├── layouts/           # Page structural templates (MainLayout)
│   │   └── utils/             # Pure calculation helpers (date, math, strings)
│   │
│   ├── assets/                # 🖼️ Static resources (brand logo, avatars)
│   ├── main.js                # 🔌 SPA Bootloader Orchestrator
│   └── style.css              # 🎨 Central application CSS system
│
├── index.html                 # 🌐 Primary SPA Single HTML Page
├── vite.config.js             # 🛠️ Vite packaging configurations
├── .env.development           # 🔧 Development variables (Mock API enabled)
├── .env.production            # 🚀 Production variables (Real endpoints)
├── .eslintrc.cjs              # 🚨 ESLint code style rules
├── .prettierrc                # 📝 Prettier visual formatting rules
└── package.json               # 📦 Third-party libraries register & build scripts
```

---

## 🚦 Strict Architectural Boundaries & import Rules

To maintain high code quality and prevent layout bugs, always follow these folder boundary rules:

| Directory | Allowed to Import From | **STRICTLY FORBIDDEN to Import From** | Rationale |
| :--- | :--- | :--- | :--- |
| `src/core/` | Other core components, `shared/` | `src/features/` | Core services must be generic and platform-wide; they cannot depend on business-logic page modules. |
| `src/features/` | `src/core/`, `src/shared/` | Other feature modules (e.g. `/auth` importing from `/dashboard`) | Feature folders must be self-contained; cross-feature imports cause tight coupling and circular dependency errors. |
| `src/shared/` | Reusable utilities, Bootstrap | `src/core/`, `src/features/` | Shared components are stateless Lego blocks. They must remain completely decoupled from routing, session state, or API servers. |

---

## 💡 Quick Code Cheat-Sheet for Junior Engineers

*   **To register a new page**:
    1.  Create a folder under `src/features/my-feature/`.
    2.  Write your route object with `path`, `title`, `view`, and `initEvents`.
    3.  Import and add it to the bootstrap array inside [main.js](file:///c:/kishor/projects/B-ERP/frontend/src/main.js).
*   **To trigger page-change navigation**:
    *   Do **not** use `window.location.href`. Instead, programmatically route the user via:
    ```javascript
    import router from '@core/router/router';
    router.navigate('/dashboard');
    ```
*   **To communicate between disconnected components**:
    *   Never tightly couple them by importing files! Use the global, decoupled EventBus:
    ```javascript
    import { eventBus } from '@core/events/eventBus';
    
    // In Component A: Publish an event
    eventBus.publish('auth:session_cleared');
    
    // In Component B: Subscribe to the event
    eventBus.subscribe('auth:session_cleared', () => { ... });
    ```

---

*Need help or ran into an unexpected bug? Ask a senior engineer or run the `/grill-me` slash command to align on any global project structure configurations!*
