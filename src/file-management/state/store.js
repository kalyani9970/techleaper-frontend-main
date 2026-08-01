/**
 * state/store.js
 * Lightweight reactive store — replaces the scattered `let` globals in the
 * original template script with a single, observable state object.
 *
 * Usage:
 *   import { store, subscribe } from '../state/store.js';
 *
 *   // Read
 *   const folderId = store.currentFolderId;
 *
 *   // Write (triggers subscribers)
 *   store.set({ currentFolderId: 5 });
 *
 *   // React to changes
 *   subscribe('currentFolderId', (newVal) => renderFolderGrid(newVal));
 */

// ── Initial state ─────────────────────────────────────────────────────────────

const _state = {
  /** Active sidebar page: 'dashboard'|'files'|'upload'|'recent'|'shared'|'starred'|'trash' */
  currentPage: 'dashboard',

  /** Current view mode in the files page */
  currentView: /** @type {'grid'|'list'} */ ('grid'),

  /** Folder the user is currently browsing (null = root) */
  currentFolderId: /** @type {number|null} */ (null),

  /** Breadcrumb trail: [{ id: number|null, name: string }] */
  breadcrumb: [{ id: null, name: 'My Files' }],

  /** Files loaded in the current folder (FileSearchResultDto[]) */
  files: /** @type {any[]} */ ([]),

  /** Folders loaded in the current folder (FolderDto[]) */
  folders: /** @type {any[]} */ ([]),

  /** Full folder tree for sidebar (FolderNodeDto[]) */
  folderTree: /** @type {any[]} */ ([]),

  /** IDs of selected files */
  selectedFiles: new Set(),

  /** The file/folder the context menu is currently targeting */
  contextTarget: /** @type {any|null} */ (null),

  /** Whether a file load is in progress */
  loading: false,

  /** Starred file IDs (client-side only — no backend endpoint for stars) */
  starredIds: new Set(
    JSON.parse(localStorage.getItem('fm_starred') || '[]')
  ),

  /** Chunk upload state */
  chunk: {
    current: 0,
    total: 0,
    guid: /** @type {string|null} */ (null),
  },
};

// ── Subscriber registry ───────────────────────────────────────────────────────

/** @type {Map<string, Set<Function>>} */
const _subs = new Map();

/**
 * Subscribe to a specific state key.
 * @param {string} key
 * @param {(newValue: any, oldValue: any) => void} fn
 * @returns {() => void} unsubscribe function
 */
export function subscribe(key, fn) {
  if (!_subs.has(key)) _subs.set(key, new Set());
  _subs.get(key).add(fn);
  return () => _subs.get(key)?.delete(fn);
}

function _notify(key, newVal, oldVal) {
  _subs.get(key)?.forEach(fn => fn(newVal, oldVal));
}

// ── Public store proxy ────────────────────────────────────────────────────────

export const store = new Proxy(_state, {
  get(target, key) {
    return target[key];
  },
  set(target, key, value) {
    // Prevent accidental direct assignment — use store.set()
    console.warn(`[store] Use store.set({ ${key} }) instead of direct assignment.`);
    return false;
  },
});

/**
 * Update one or more state keys and notify subscribers.
 * @param {Partial<typeof _state>} patch
 */
export function storeSet(patch) {
  for (const [key, newVal] of Object.entries(patch)) {
    const oldVal = _state[key];
    _state[key] = newVal;
    _notify(key, newVal, oldVal);
  }
}

// ── Convenience actions ───────────────────────────────────────────────────────

/** Navigate into a folder, updating breadcrumb automatically. */
export function navigateToFolder(folderId, folderName) {
  let crumb;
  if (folderId === null) {
    crumb = [{ id: null, name: 'My Files' }];
  } else {
    // Find if we're going back up the trail
    const idx = _state.breadcrumb.findIndex(b => b.id === folderId);
    if (idx !== -1) {
      crumb = _state.breadcrumb.slice(0, idx + 1);
    } else {
      crumb = [..._state.breadcrumb, { id: folderId, name: folderName }];
    }
  }
  storeSet({ currentFolderId: folderId, breadcrumb: crumb, selectedFiles: new Set() });
}

/** Toggle a file's starred state (persisted to localStorage). */
export function toggleStar(fileId) {
  const starred = new Set(_state.starredIds);
  if (starred.has(fileId)) {
    starred.delete(fileId);
  } else {
    starred.add(fileId);
  }
  localStorage.setItem('fm_starred', JSON.stringify([...starred]));
  storeSet({ starredIds: starred });
}

/** Toggle file selection. */
export function toggleSelect(fileId) {
  const sel = new Set(_state.selectedFiles);
  if (sel.has(fileId)) sel.delete(fileId);
  else sel.add(fileId);
  storeSet({ selectedFiles: sel });
}

/** Clear all selected files. */
export function clearSelection() {
  storeSet({ selectedFiles: new Set() });
}