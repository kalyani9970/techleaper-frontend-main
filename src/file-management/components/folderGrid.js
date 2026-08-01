/**
 * components/folderGrid.js
 * Renders the #folderGrid in the files page.
 * Uses the exact .folder-card HTML structure from the template.
 * Wires folder actions to real API calls.
 */

import { deleteFolder, renameFolder } from '../api/folders.api.js';
import { store, storeSet, navigateToFolder, subscribe } from '../state/store.js';
import { toast } from '../utils/toast.js';
import { showPage } from './sidebar.js';
import { renderFolderTree } from './sidebar.js';

// ── Render ────────────────────────────────────────────────────────────────────

/**
 * Renders all folder cards from store.folders into #folderGrid.
 * Called whenever store.folders changes.
 */
export function renderFolderGrid() {
  const container = document.getElementById('folderGrid');
  if (!container) return;

  const folders = store.folders;

  if (!folders.length) {
    container.innerHTML = `
      <div style="color:var(--fm-text-muted);font-size:13px;padding:4px 0 16px;">
        No folders here yet.
      </div>`;
    return;
  }

  container.innerHTML = folders.map(f => {
    const name = _esc(f.folder_Name ?? f.Folder_Name ?? '');
    const id   = f.id ?? f.Id;
    return `
      <div class="folder-card" id="fcard_${id}"
           ondblclick="window._folderOpen(${id}, '${name}')"
           oncontextmenu="event.preventDefault()">
        <div class="folder-icon-wrap"><i class="bi bi-folder-fill"></i></div>
        <div class="folder-name" title="${name}">${name}</div>
        <div class="folder-meta">Folder</div>
        <div class="folder-menu dropdown">
          <button class="btn btn-sm p-0" data-bs-toggle="dropdown"
                  onclick="event.stopPropagation()" title="Options">
            <i class="bi bi-three-dots" style="font-size:14px;color:var(--fm-text-muted)"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-end" style="font-size:13px;min-width:140px">
            <li>
              <a class="dropdown-item" onclick="window._folderOpen(${id}, '${name}')">
                <i class="bi bi-folder2-open me-2"></i>Open
              </a>
            </li>
            <li>
              <a class="dropdown-item" onclick="window._folderRename(${id}, '${name}')">
                <i class="bi bi-pencil me-2"></i>Rename
              </a>
            </li>
            <li><hr class="dropdown-divider"></li>
            <li>
              <a class="dropdown-item text-danger" onclick="window._folderDelete(${id}, '${name}')">
                <i class="bi bi-trash3 me-2"></i>Delete
              </a>
            </li>
          </ul>
        </div>
      </div>`;
  }).join('');
}

function _esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, "\\'");
}

// ── Global handlers ───────────────────────────────────────────────────────────

/** Open a folder — navigate into it and switch to files page. */
window._folderOpen = function(folderId, folderName) {
  navigateToFolder(folderId, folderName);
  showPage('files');
};

/** Rename a folder inline via prompt, then call API. */
window._folderRename = async function(folderId, currentName) {
  const newName = prompt('Rename folder:', currentName);
  if (!newName || newName.trim() === currentName) return;

  const ok = await toast.try(
    () => renameFolder(folderId, newName.trim()),
    'Rename failed'
  );
  if (ok !== null) {
    toast.success(`Folder renamed to "${newName.trim()}"`);
    // Refresh folder list and sidebar tree
    window._reloadCurrentFolder?.();
    renderFolderTree();
  }
};

/** Delete a folder after confirmation, then call API. */
window._folderDelete = async function(folderId, folderName) {
  if (!confirm(`Delete folder "${folderName}"? Files inside will also be removed.`)) return;

  const ok = await toast.try(
    () => deleteFolder(folderId),
    'Delete failed'
  );
  if (ok !== null) {
    toast.success(`Folder "${folderName}" deleted.`);
    window._reloadCurrentFolder?.();
    renderFolderTree();
  }
};

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Subscribe to store.folders so the grid re-renders automatically.
 * Call once from main.js.
 */
export function initFolderGrid() {
  subscribe('folders', () => renderFolderGrid());
}