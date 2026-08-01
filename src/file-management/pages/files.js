/**
 * pages/files.js
 * Files page — folder/file browser with search bar and view toggle.
 * Loads folders via GET /api/folders and files via GET /api/files/search.
 * Re-loads whenever store.currentFolderId changes (folder navigation).
 */

import { searchFiles } from '../api/files.api.js';
import { getFolders } from '../api/folders.api.js';
import { store, storeSet, subscribe, navigateToFolder } from '../state/store.js';
import { toast } from '../utils/toast.js';
import { renderBreadcrumb }         from '../components/breadcrumb.js';
import { showPage }                 from '../components/sidebar.js';
import { initCreateFolderModal }    from '../components/modals/createFolder.js';

// ── Loading state ─────────────────────────────────────────────────────────────

function showFilesLoading(show) {
  storeSet({ loading: show });
  const spinner = document.getElementById('filesLoadingSpinner');
  if (spinner) spinner.style.display = show ? 'flex' : 'none';
}

// ── Core data loader ──────────────────────────────────────────────────────────

/**
 * Loads folders and files for the current folder from the API,
 * then updates the store (which triggers grid re-renders via subscriptions).
 * Exported as window._reloadCurrentFolder so any component can trigger a refresh.
 */
export async function reloadCurrentFolder() {
  const folderId = store.currentFolderId;
  showFilesLoading(true);

  const [folders, files] = await Promise.all([
    toast.try(() => getFolders(folderId), 'Could not load folders'),
    toast.try(() => searchFiles({ folderId: folderId ?? undefined }), 'Could not load files'),
  ]);

  storeSet({
    folders: folders ?? [],
    files:   files   ?? [],
  });

  showFilesLoading(false);
}

window._reloadCurrentFolder = reloadCurrentFolder;

// ── Search bar ────────────────────────────────────────────────────────────────

let _searchDebounce = null;

function initSearchBar() {
  const input = document.getElementById('filesSearchInput');
  if (!input) return;

  input.addEventListener('input', () => {
    clearTimeout(_searchDebounce);
    _searchDebounce = setTimeout(async () => {
      const term = input.value.trim();
      showFilesLoading(true);

      const files = await toast.try(
        () => searchFiles({
          searchTerm: term || undefined,
          folderId: store.currentFolderId ?? undefined,
        }),
        'Search failed'
      );

      storeSet({ files: files ?? [] });
      showFilesLoading(false);
    }, 300);
  });

  // Clear button (if present)
  document.getElementById('filesSearchClear')?.addEventListener('click', () => {
    input.value = '';
    input.dispatchEvent(new Event('input'));
  });
}

// ── Filter toolbar ────────────────────────────────────────────────────────────

function initFilterBar() {
  // Extension filter buttons (e.g. "All", "PDF", "Image", "Doc")
  document.querySelectorAll('.fm-filter-btn[data-ext]').forEach(btn => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.fm-filter-btn[data-ext]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const ext = btn.dataset.ext === 'all' ? undefined : btn.dataset.ext;
      showFilesLoading(true);
      const files = await toast.try(
        () => searchFiles({ extension: ext, folderId: store.currentFolderId ?? undefined }),
        'Filter failed'
      );
      storeSet({ files: files ?? [] });
      showFilesLoading(false);
    });
  });
}

// ── New folder button ─────────────────────────────────────────────────────────

function initNewFolderButton() {
  document.getElementById('btnNewFolder')?.addEventListener('click', () => {
    window._openCreateFolderModal?.();
  });
}

// ── "Go to root" breadcrumb shortcut ─────────────────────────────────────────

window._filesGoRoot = function() {
  navigateToFolder(null, 'My Files');
  showPage('files');
};

// ── Subscribe to folder navigation ───────────────────────────────────────────

/**
 * Whenever the user navigates into a folder (store.currentFolderId changes),
 * reload the content and update the breadcrumb.
 */
function subscribeToNavigation() {
  subscribe('currentFolderId', () => {
    renderBreadcrumb();
    reloadCurrentFolder();
  });

  subscribe('breadcrumb', () => {
    renderBreadcrumb();
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Initialises the files page: wires up all sub-components and loads initial data.
 * Call once from main.js after DOMContentLoaded.
 */
export function initFiles() {
  // Wire create-folder modal (files page owns this button)
  initCreateFolderModal();

  // Wire UI controls
  initSearchBar();
  initFilterBar();
  initNewFolderButton();

  // Start listening to navigation events
  subscribeToNavigation();

  // Render breadcrumb for initial state
  renderBreadcrumb();

  // Load root folder content on boot
  reloadCurrentFolder();
}