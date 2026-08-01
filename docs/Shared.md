# 🧩 B-ERP Reusable Shared Module Manual

Welcome to the B-ERP frontend team! This document is a **step-by-step developer guide** outlining the purpose, layout, and operation of our **Shared Directory (`src/shared/`)**. 

As a developer, you will continuously build reusable components, helper utilities, and layout wrappers. This guide explains **why** we organize our shared files this way and **how** you can use them correctly to keep the project clean and maintainable.

---

## 🏛️ The "Why" Behind Our Shared Structure

In large enterprise applications like B-ERP, we strictly enforce the **DRY (Don't Repeat Yourself)** principle and follow a **Feature-Based Decoupled Architecture**. 

Instead of writing custom dropdown buttons, toast alerts, or date formatters repeatedly inside different pages (like Dashboard or User Management), we extract them to the `src/shared/` directory.

### Key Architectural Advantages:
1.  **Single Source of Truth (SSOT)**: If we need to update our application design (e.g., changing the warning toast color from amber to red), we edit a single shared component, and the update immediately applies across the entire ERP app!
2.  **Lighter Feature Packages**: It keeps page-specific feature directories clean and light. Feature files focus strictly on *business logic*, importing structural UI elements as external Lego blocks.
3.  **Preventing Dependency Cycles**: By keeping UI layouts and utilities separate, we prevent mutual folder imports that lead to memory leaks, circular dependencies, and browser crash loops.

---

## 📁 Shared Folder Structure Overview

Here is a map of the subfolders inside `src/shared/` and the exact purpose of each:

```text
src/shared/
├── components/          # 🧱 Reusable Atomic UI Components (Buttons, Dialogs, Toasts)
│   ├── button/          # Shared custom button triggers
│   └── toast/           # Central toast notification widget
│
├── layouts/             # 🖼️ Structural Page Shells (Headers, SideNav, Footers)
│   ├── MainLayout.html  # Layout structural template (Sidebar + Topbar)
│   └── MainLayout.js    # Layout event bindings & routing configurations
│
├── utils/               # ⚙️ Generic Non-UI Helper Functions (Date, Currency, Math)
│   # (e.g. dateFormatting.js, currencyFormatter.js)
│
└── constants/           # 🏷️ Global Constant Tables, Mappings, and Action Registries
    # (e.g. httpCodes.js, roles.js)
```

### 1. `components/` (Reusable Atomic UI)
These are independent, reusable UI widgets. They are completely modular and **do not know about pages or routers**. They receive input (like text, status type, or title) and output beautifully styled HTML structure.
*   *Example*: The Toast component ([toast.js](file:///c:/kishor/projects/B-ERP/frontend/src/shared/components/toast/toast.js) & [toast.html](file:///c:/kishor/projects/B-ERP/frontend/src/shared/components/toast/toast.html)).

### 2. `layouts/` (Page Containers)
Layouts are structural templates that contain persistent components like sidebars, headers, and footers. They wrap page-level views and coordinate global event listeners.
*   *Example*: The MainLayout wrapper ([MainLayout.js](file:///c:/kishor/projects/B-ERP/frontend/src/shared/layouts/MainLayout.js)).

### 3. `utils/` (Helper Logic)
Pure JavaScript files containing mathematical, text-formatting, or validation functions. They have **no HTML** and **no styles**.
*   *Example*: A function like `formatCurrency(1284500)` that returns `"$1,284,500"`.

### 4. `constants/` (Static Configuration Mapping)
Read-only dictionaries or configuration lists that are referenced throughout the application (e.g., standard dropdown option arrays, access permission scopes).

---

## 🛠️ Step-by-Step Guide: Creating & Using a Shared Component

Let’s build and use a shared UI element—a **"Status Badge"**—to display whether an item is Active, Pending, or Completed.

---

### Step 1: Create the Component Files
Inside `src/shared/components/`, create a new folder named `status-badge/` containing two files:
1.  `badge.html` (the visual structure)
2.  `badge.js` (the component compiler)

---

### Step 2: Write the Template Structure (`badge.html`)
Use standard Bootstrap classes to support flexible background alerts:

```html
<!-- src/shared/components/status-badge/badge.html -->
<span class="badge {{badgeClass}} px-2.5 py-1 fw-bold text-uppercase border">
  {{label}}
</span>
```

---

### Step 3: Write the JS Presentation Logic (`badge.js`)
Load the template, swap out parameters dynamically, and export a clean function:

```javascript
// src/shared/components/status-badge/badge.js
import badgeTemplate from './badge.html?raw';

const BADGE_THEMES = {
  active: 'bg-success-subtle text-success border-success-subtle',
  pending: 'bg-warning-subtle text-warning border-warning-subtle',
  inactive: 'bg-danger-subtle text-danger border-danger-subtle',
  info: 'bg-primary-subtle text-primary border-primary-subtle'
};

/**
 * Shared Status Badge Component
 * @param {string} label - The text label inside the badge (e.g. "Completed")
 * @param {string} status - The system status tier ('active' | 'pending' | 'inactive' | 'info')
 * @returns {string} Fully compiled HTML string
 */
export function StatusBadge(label, status = 'info') {
  const themeClass = BADGE_THEMES[status.toLowerCase()] || BADGE_THEMES.info;
  
  return badgeTemplate
    .replace('{{badgeClass}}', themeClass)
    .replace('{{label}}', label);
}
```

---

### Step 4: Import and Utilize inside a Feature View
Now, you can import your new shared component inside any feature module (e.g., `src/features/user-management/index.js`) and render it dynamically inside your page layout:

```javascript
// 1. Import the shared component
import { StatusBadge } from '@shared/components/status-badge/badge';

export const userManagementRoute = {
  path: '/employees',
  protected: true,
  view: () => {
    // 2. Render status badges dynamically
    const adminBadge = StatusBadge('Administrator', 'info');
    const statusBadge = StatusBadge('Active', 'active');

    return `
      <div class="card p-4 fade-in">
        <h3>User Profiles</h3>
        <div class="d-flex align-items-center gap-2 mt-3">
          <span>Sarah Henderson</span>
          ${adminBadge}
          ${statusBadge}
        </div>
      </div>
    `;
  }
};
```

---

## 🚫 Strict Architectural Boundaries (Crucial Rules)

To prevent breaking our build system or causing circular dependency errors, keep these three rules in mind:

> [!CAUTION]
> **Rule 1: Never Import from Features inside Shared**
> Files inside `src/shared/` **must never** import anything from `src/features/`. The shared directory is a foundation layer—it does not know which pages exist.
> *   🔴 **Incorrect**: `import { userList } from '@features/user-management/index';` inside `src/shared/components/toast/toast.js`.
> *   🟢 **Correct**: Pass `userList` into your component function as an argument when calling it from your feature page.

> [!IMPORTANT]
> **Rule 2: Components Must Be Pure and Stateless**
> A shared UI component should not fetch databases, handle session states, or direct navigation itself. It should simply accept configuration inputs, render HTML, and return it.

> [!TIP]
> **Rule 3: Rely Purely on Bootstrap 5.3**
> Keep styling flexible. Always design layouts and component templates using standard Bootstrap class utilities. This ensures everything looks cohesive and aligns with our branding manual.

---

*Need help or ran into an unexpected bug? Ask a senior engineer or run the `/grill-me` slash command to align on any folder structure questions!*
