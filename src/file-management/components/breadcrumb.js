/**
 * components/breadcrumb.js
 * Renders the #breadcrumb bar in the files page and wires up navigation.
 * Subscribes to store.breadcrumb so it auto-updates whenever the folder changes.
 *
 * HTML target (already in template):
 *   <div class="fm-breadcrumb" id="breadcrumb">…</div>
 */

import { store, subscribe, navigateToFolder } from '../state/store.js';
import { showPage } from './sidebar.js';

// ── Render ────────────────────────────────────────────────────────────────────

/**
 * Renders the breadcrumb trail from store.breadcrumb.
 * Matches the template's .fm-breadcrumb / .sep / .current structure exactly.
 */
export function renderBreadcrumb() {
  const el = document.getElementById('breadcrumb');
  if (!el) return;

  const crumbs = store.breadcrumb;

  el.innerHTML = crumbs.map((crumb, i) => {
    const isLast = i === crumbs.length - 1;

    if (isLast) {
      return `<span class="current">${_esc(crumb.name)}</span>`;
    }

    return `
      <span onclick="window._breadcrumbNav(${i})" title="Go to ${_esc(crumb.name)}">
        ${_esc(crumb.name)}
      </span>
      <span class="sep">/</span>
    `;
  }).join('');
}

function _esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ── Global handler (called from inline onclick in generated HTML) ──────────────

/**
 * Navigate to a breadcrumb item by its index in the trail.
 * @param {number} idx
 */
window._breadcrumbNav = function(idx) {
  const crumbs = store.breadcrumb;
  if (idx < 0 || idx >= crumbs.length) return;

  const target = crumbs[idx];
  navigateToFolder(target.id, target.name);
  // Trigger file reload — pages/files.js subscribes to currentFolderId
  showPage('files');
};

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Wire up the breadcrumb to reactively re-render whenever the folder trail changes.
 * Call once from main.js after DOMContentLoaded.
 */
export function initBreadcrumb() {
  // Render immediately with current state
  renderBreadcrumb();

  // Re-render on every breadcrumb change
  subscribe('breadcrumb', () => renderBreadcrumb());
}