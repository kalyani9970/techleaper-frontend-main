# 🪵 B-ERP Enterprise Tiered Logging Service Manual

Welcome to the B-ERP frontend team! This document is a **step-by-step developer guide** explaining how to use our centralized, tiered logging system. 

In B-ERP, we avoid using raw `console.log` statements in our codebase. Instead, we use `logger`—a high-performance, tiered logging service that provides styled console debugging, automatic level filtering based on environments, and automated error tracking in production.

---

## 🏗️ Architecture & How It Works

The logging system is located at [loggingService.js](file:///c:/kishor/projects/B-ERP/frontend/src/core/services/loggingService.js). It supports **four severity tiers** and implements environment-based filtering and automatic crash reporting.

```mermaid
graph TD
    A[Log Triggered: e.g., logger.info] --> B{Log Level <= Environment Level?}
    B -- No --> C[Ignore Log (Silent)]
    B -- Yes --> D[Print Styled Output to Developer Console]
    D --> E{Is Level ERROR && Environment is Production?}
    E -- Yes --> F[Telemetry Engine: Assemble System Metadata Payload]
    F --> G[Dispatch to server via navigator.sendBeacon]
    E -- No --> H[Process Complete]
```

### 1. Unified Log Severity Tiers
We define four levels of log severity, each mapped to a numeric weight:
*   `DEBUG` (0): Intended for verbose development logs, API responses, and local troubleshooting variables.
*   `INFO` (1): Intended for standard operational lifecycle events (e.g., router page changes, successful login).
*   `WARN` (2): Intended for non-critical warnings that do not halt the application but need attention (e.g., mock database usage).
*   `ERROR` (3): Intended for critical failures, caught exceptions, and system-wide blockages.

### 2. Environment Level Control
The logger reads the active log level filter from your environment files (`VITE_LOG_LEVEL` variable):
*   In **Development** ([.env.development](file:///c:/kishor/projects/B-ERP/frontend/.env.development)): `VITE_LOG_LEVEL=DEBUG` is set, meaning **all** logs (DEBUG, INFO, WARN, ERROR) are printed to your browser console.
*   In **Production** ([.env.production](file:///c:/kishor/projects/B-ERP/frontend/.env.production)): `VITE_LOG_LEVEL=WARN` is set, which filters out DEBUG and INFO messages to ensure fast performance and prevent console cluttering, printing only WARN and ERROR messages.

---

## 🛠️ Step-by-Step Developer Usage Guide

Follow these simple steps to implement logging inside your code.

---

### Step 1: Import the Logger Service
First, import the named `logger` instance at the top of your JavaScript file:

```javascript
import { logger } from '@core/services/loggingService';
```

---

### Step 2: Log Verbose Development Traces (DEBUG)
Use `logger.debug` when you want to print variables, network responses, or internal system steps that are only useful to you during local development.

```javascript
const userData = { username: "shill", access: "Operator" };

// Log diagnostic variables
logger.debug('AuthPresenter', 'Successfully fetched operator profile response:', userData);
```

*   **Console Output Style**: Bright Cyan text for context, soft gray text for message details.
*   **Production Behavior**: **Hidden** (silenced) in production configurations.

---

### Step 3: Log Milestones & Routings (INFO)
Use `logger.info` when you want to record high-level application events that indicate healthy operation (e.g., component successfully loaded, user actions completed).

```javascript
// Log layout rendering success
logger.info('Router', `Evaluating location state target: "${hashPath}"`);
```

*   **Console Output Style**: Vibrant Indigo text for context, clean white/gray text for messages.
*   **Production Behavior**: **Hidden** in production configurations.

---

### Step 4: Log Warnings & Warnings (WARN)
Use `logger.warn` when something unexpected happens that doesn't crash the page, but might lead to future problems (e.g., resource timeout, fallback configs, deprecated functions).

```javascript
// Log routing failures that fall back to root page
logger.warn('Router', `Route match failed for "${hash}". Executing root redirection.`);
```

*   **Console Output Style**: Vibrant Amber text for context, light gray text for messages.
*   **Production Behavior**: **Visible** in production.

---

### Step 5: Log Failures & Exceptions (ERROR)
Use `logger.error` to log caught exceptions, failed server requests, or broken state parameters. **Always pass the `Error` object as the third argument** so the system can extract stack traces.

```javascript
try {
  // Simulating an operation that fails
  throw new Error("Local database sync timed out after 5000ms.");
} catch (error) {
  // Log critical failure with error context
  logger.error('DatabaseSync', 'Failed to synchronize local cache indexes', error);
}
```

*   **Console Output Style**: Strong Red text for context, clean text for messages, followed by a formatted Stack Trace dump.
*   **Production Behavior**: **Visible** in production. **Additionally triggers remote telemetry reporting.**

---

## 🛰️ Production Telemetry Dispatch

In production environments (`import.meta.env.PROD === true`), whenever a developer triggers `logger.error()`, the system automatically offloads diagnostics to our analytics backend `/api/telemetry/logs`.

This dispatch happens automatically without slowing down or blocking the user's browser, utilizing the native **Web Beacon API** (`navigator.sendBeacon`):

```javascript
const payload = {
  context: "DatabaseSync",
  message: "Failed to synchronize local cache indexes",
  stack: "Error: Local database sync timed out...\n    at MyFeature.js:14:12",
  timestamp: "2026-05-27T14:02:15.123Z",
  url: "https://b-erp.com/#/dashboard",
  userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ..."
};
```

### Advantages of navigator.sendBeacon:
1.  **Non-Blocking**: It runs asynchronously in the browser background, separate from our primary application process thread.
2.  **Reliability**: The browser guarantees the telemetry payload will be transmitted successfully even if the user closes the tab or navigates away from our site immediately after the crash!

---

## 📋 Best Practices for Logging

To maintain a clean, readable, and highly informative console environment:

1.  **Pick Clear Context Names**: The first argument in every log function is the `context` (usually the class name, module name, or feature component). Keep it descriptive and uniform (e.g. `'Router'`, `'AuthService'`, `'InventoryList'`).
2.  **Never Log Sensitive Information**: **Never** log passwords, session tokens, security questions, or personal identifiable information (PII) like home addresses or phone numbers.
3.  **Use Args for Variables**: Instead of using string interpolation (like `logger.debug('context', `User count is ${count}`)`), pass dynamic variables as extra trailing arguments:
    *   **Good**: `logger.debug('UserStore', 'User count updated', count, userList);`
    *   **Avoid**: `logger.debug('UserStore', `User count updated: ${count}`);`
4.  **Handle Errors Safely**: Always wrap operations that might fail in a `try/catch` block, and log details inside the `catch` block with `logger.error`.

---

## 🔍 Cheat-Sheet Table

| Method | Level Weight | Dev Console Color | Production Behavior | Telemetry Dispatched |
| :--- | :--- | :--- | :--- | :--- |
| `logger.debug(...)` | 0 | 🟦 Cyan (`#06b6d4`) | Hidden | No |
| `logger.info(...)` | 1 | 🟪 Indigo (`#6366f1`) | Hidden | No |
| `logger.warn(...)` | 2 | 🟧 Amber (`#f59e0b`) | Visible | No |
| `logger.error(...)` | 3 | 🟥 Red (`#ef4444`) | Visible | **Yes (via sendBeacon)** |

---

*Need help or ran into an unexpected bug? Ask a senior engineer or run the `/grill-me` slash command to align on any logging service configurations!*
