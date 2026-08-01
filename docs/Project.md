# 🚀 B-ERP Frontend Setup & Operations Manual

Welcome to the B-ERP Enterprise Portal frontend development team! This is your comprehensive, step-by-step operations manual to set up the project locally, run the development tools, compile builds, and verify code quality.

---

## 📋 Prerequisites

Before starting, ensure you have the following installed on your machine:
*   **Node.js**: `v18.x` or higher (LTS recommended)
*   **npm**: `v9.x` or higher
*   **Git**: For version control management

To check your versions, run the following commands in your terminal:
```bash
node -v
npm -v
git --version
```

---

## 🛠️ Step-by-Step Setup Guide

Follow these sequential steps to get the application running on your local machine.

---

### Step 1: Install Dependencies
Open your terminal inside the project root directory (`c:\kishor\projects\B-ERP\frontend`) and run:

```bash
npm install
```

*Alternative shorthand command:*
```bash
npm i
```

> [!NOTE]
> This command reads [package.json](file:///c:/kishor/projects/B-ERP/frontend/package.json) and downloads all third-party libraries (including **Vite**, **Bootstrap 5.3**, and **Prettier**) into your local `node_modules` folder.

---

### Step 2: Configure Environment Variables
The application uses environment files to manage API endpoints and logging configurations. 

Verify that the following pre-configured files are present in the project root:
*   [.env.development](file:///c:/kishor/projects/B-ERP/frontend/.env.development): For local development with mock APIs enabled (`VITE_ENABLE_MOCK_API=true`).
*   [.env.production](file:///c:/kishor/projects/B-ERP/frontend/.env.production): For final production builds referencing real servers.

---

### Step 3: Run the Development Server
To launch the hot-reloading development server, run:

```bash
npm run dev
```

Upon running, Vite will compile your assets and display the local development URL:
```text
  VITE v5.2.0  ready in 320 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

Open **`http://localhost:5173/`** in your browser to view the running application. Any code changes you save in your editor will update in the browser instantly!

---

### Step 4: Run Code Quality Checks (Linter)
Before committing any code changes, ensure they comply with our code style guidelines using ESLint:

```bash
# Run the code linter to report styling issues
npm run lint

# Automatically fix common formatting and linting violations
npm run lint:fix
```

---

### Step 5: Format Code Automatically
We use **Prettier** to keep code formatting uniform across all developer machines. To automatically format your HTML, CSS, and JS files, run:

```bash
npm run format
```

---

### Step 6: Compile the Production Build
When your feature is complete and verified, bundle all code and assets into a highly-optimized, minified package for production deploy:

```bash
npm run build
```

> [!IMPORTANT]
> The built assets will compile into the `/dist` directory. This directory contains static HTML, CSS, and JS files ready to be served from any static web server or CDN.

---

### Step 7: Preview the Production Build Locally
To verify that the production build runs flawlessly before publishing it to staging or production, spin up a local server hosting the build package:

```bash
npm run preview
```

Open **`http://localhost:4173/`** in your browser to inspect the production bundle.

---

## 📁 Project Directory Walkthrough

Here is a map of the repository so you know exactly where to locate and write your code:

```text
B-ERP/frontend/
├── docs/                      # 📖 Technical developer documentation
│   ├── SideNav.md             # How to use the Sidebar & MainLayout
│   └── Project.md             # Project setup and commands (This file!)
│
├── src/                       # 💻 Application Source Code
│   ├── core/                  # 🧠 Central Architecture & Services
│   │   ├── events/            # Custom EventBus publisher-subscriber setup
│   │   ├── router/            # SPA Hash Router and Route Guard engines
│   │   ├── services/          # Logging, Auth, and API services
│   │   └── state/             # GlobalStore reactive state engine
│   │
│   ├── features/              # ⚙️ Modular Features (Pages)
│   │   ├── dashboard/         # Dashboard / Overview page module
│   │   └── user-management/   # User details and access lists
│   │
│   ├── shared/                # 🧩 Shared / Reusable components
│   │   ├── components/        # Reusable custom UI components (e.g. Toasts)
│   │   └── layouts/           # MainLayout structural shell (Sidebar, Topbar)
│   │
│   ├── assets/                # 🖼️ Static assets (images, icons)
│   └── style.css              # 🎨 Central application CSS system
│
├── index.html                 # 🌐 SPA Entry HTML File
├── vite.config.js             # 🛠️ Vite configuration parameters
└── package.json               # 📦 Dependency register & build scripts
```

---

## 💡 Quick Cheat-Sheet for Freshers

| Command | Purpose | When to use it |
| :--- | :--- | :--- |
| `npm i` | Install libraries | When you first clone the project, or when a teammate adds new dependencies. |
| `npm run dev` | Launch local site | Used continuously throughout the day during development. |
| `npm run lint` | Inspect code style | Run before staging your git commits. |
| `npm run lint:fix` | Fix code style | Runs automatically to clean up lint issues. |
| `npm run format` | Clean up formatting | Keeps your code lines and indents uniform. |
| `npm run build` | Compile for release | Run to test or deploy final changes. |
| `npm run preview` | Verify release bundle | Used to inspect final builds before deployment. |

---

*Need help or ran into an unexpected bug? Ask a senior engineer or run the `/grill-me` slash command to align on any setup issues!*
