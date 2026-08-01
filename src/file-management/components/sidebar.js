/**
 * components/sidebar.js
 * Manages:
 *  1. Page navigation (showPage) — switches .fm-page active class
 *  2. Sidebar nav item highlighting
 *  3. Folder tree rendering from the real API (getFolderTree)
 *  4. Folder tree expand/collapse toggle
 *  5. Folder click → navigates into that folder on the files page
 */

import { getFolderTree } from '../api/folders.api.js';
import { store, storeSet, navigateToFolder } from '../state/store.js';
import { toast } from '../utils/toast.js';

// Nav item order matches the DOM order in the HTML template
const PAGE_NAV_INDEX = {
  dashboard: 0,
  files:     1,
  recent:    2,
  shared:    3,
  starred:   4,
  upload:    5,
  trash:     6,
};

// ── Page switching ────────────────────────────────────────────────────────────

/**
 * Shows a page panel and highlights the matching nav item.
 * Mirrors the template's showPage() exactly — uses the same .fm-page / .fm-nav-item selectors.
 * @param {string} page
 */
export function showPage(page) {
  storeSet({ currentPage: page });

  // Toggle page panels
  document.querySelectorAll('.fm-page').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById(`page-${page}`);
  if (panel) panel.classList.add('active');

  // Highlight nav item
  document.querySelectorAll('.fm-nav-item').forEach(n => n.classList.remove('active'));
  const idx = PAGE_NAV_INDEX[page];
  if (idx !== undefined) {
    const items = document.querySelectorAll('.fm-nav-item');
    items[idx]?.classList.add('active');
  }
}

// ── Folder tree ───────────────────────────────────────────────────────────────

/**
 * Loads the folder tree from the API and renders it into #folderTree.
 * Called once on boot; call again after create/delete/rename folder.
 */
export async function renderFolderTree() {
  const container = document.getElementById('folderTree');
  if (!container) return;

  const tree = await toast.try(
    () => getFolderTree(),
    'Could not load folders'
  );

  if (!tree) {
    container.innerHTML = `<div style="font-size:12px;color:#555968;padding:8px">Failed to load folders.</div>`;
    return;
  }

  storeSet({ folderTree: tree });
  container.innerHTML = _buildTreeHTML(tree, 0);
}

/**
 * Recursively builds the sidebar folder tree HTML.
 * Matches the template's .folder-tree-item / .folder-children structure exactly.
 * @param {any[]} folders
 * @param {number} level
 * @returns {string}
 */
function _buildTreeHTML(folders, level) {
  if (!folders?.length) return '';

  return folders.map(f => {
    const hasChildren = f.children?.length > 0;
    const indent = `padding-left:${8 + level * 14}px`;

    const toggle = hasChildren
      ? `<i class="bi bi-chevron-right toggle" id="tgl_${f.id}" onclick="window._sidebarToggle(event,${f.id})"></i>`
      : `<span style="width:12px;display:inline-block"></span>`;

    const children = hasChildren
      ? `<div class="folder-children" id="ftc_${f.id}" style="display:none">${_buildTreeHTML(f.children, level + 1)}</div>`
      : '';

    return `
      <div>
        <div class="folder-tree-item" id="ftree_${f.id}"
             onclick="window._sidebarNavigate(${f.id}, '${_esc(f.folder_Name ?? f.Folder_Name)}')"
             style="${indent}">
          ${toggle}
          <i class="bi bi-folder-fill folder-icon"></i>
          <span style="flex:1">${_esc(f.folder_Name ?? f.Folder_Name)}</span>
        </div>
        ${children}
      </div>`;
  }).join('');
}

function _esc(str = '') {
  return String(str).replace(/'/g, "\\'").replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Global handlers (called from inline onclick in the generated HTML) ─────────

/**
 * Expand / collapse a folder node in the sidebar tree.
 */
window._sidebarToggle = function(e, id) {
  e.stopPropagation();
  const ch  = document.getElementById(`ftc_${id}`);
  const tgl = document.getElementById(`tgl_${id}`);
  if (!ch || !tgl) return;
  const open = ch.style.display === 'none';
  ch.style.display  = open ? 'block' : 'none';
  tgl.className     = open
    ? 'bi bi-chevron-down toggle'
    : 'bi bi-chevron-right toggle';
};

/**
 * Navigate into a folder from the sidebar tree.
 * Switches to the files page and loads that folder's contents.
 */
window._sidebarNavigate = function(folderId, folderName) {
  // Mark active in sidebar
  document.querySelectorAll('.folder-tree-item').forEach(el => el.classList.remove('active'));
  document.getElementById(`ftree_${folderId}`)?.classList.add('active');

  navigateToFolder(folderId, folderName);
  showPage('files');
};

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Wire up all sidebar nav item clicks and load the folder tree.
 * Call once from main.js after DOMContentLoaded.
 */
export async function initSidebar() {
  // Bind nav items by index to match PAGE_NAV_INDEX order
  const pages = ['dashboard', 'files', 'recent', 'shared', 'starred', 'upload', 'trash'];
  document.querySelectorAll('.fm-nav-item').forEach((el, i) => {
    if (pages[i]) {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        showPage(pages[i]);
      });
    }
  });

  await renderFolderTree();
}