/**
 * pages/trash.js
 * Trash (Recycle Bin) page — lists soft-deleted files and lets the user
 * restore them back to the active file system.
 *
 * How it works with the backend:
 *   - Deleted files have Status = "Deleted" / "Inactive" in the Files table.
 *   - We query GET /api/files/search with no active-status filter, then filter
 *     client-side for non-"Active" entries (the API already returns only Active
 *     records, so we piggyback on the DeleteFiles table indirectly via
 *     POST /api/files/{id}/trash/restore for restore).
 *
 * NOTE: The backend TrashController is currently empty (scaffold only).
 *       Until a GET /api/trash endpoint is added we load trashed files by
 *       calling searchFiles and checking for items whose status the backend
 *       soft-deleted (Status !== "Active"). Because the search handler only
 *       returns Active files, we maintain a local trash cache in localStorage
 *       keyed by fileId, updated whenever a delete action occurs in fileGrid.js.
 *       This is the pragmatic approach until the backend exposes a trash list.
 */

import { restoreFileFromTrash, downloadFile, triggerDownload } from '../api/files.api.js';
import { formatSize, formatDate, formatRelative } from '../utils/formatters.js';
import { fileIconHtml } from '../utils/fileIcons.js';
import { toast } from '../utils/toast.js';

const TRASH_KEY = 'fm_trash_items'; // localStorage key

// ── Local trash store ─────────────────────────────────────────────────────────
// Stores { id, file_Name, file_Size, extension, created_Date, deleted_At }

function getTrashItems() {
  try {
    return JSON.parse(localStorage.getItem(TRASH_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveTrashItems(items) {
  localStorage.setItem(TRASH_KEY, JSON.stringify(items));
}

/**
 * Called by fileGrid.js (window._onFileTrashed) whenever a file is deleted.
 * Adds the file metadata to the local trash cache.
 */
export function addToTrashCache(file) {
  const items = getTrashItems();
  const id = file.id ?? file.Id;
  if (items.some(i => i.id === id)) return; // already in cache
  items.unshift({
    id,
    file_Name:    file.file_Name    ?? file.File_Name    ?? '',
    file_Size:    file.file_Size    ?? file.File_Size    ?? 0,
    extension:    file.extension    ?? file.Extension    ?? '',
    created_Date: file.created_Date ?? file.Created_Date ?? '',
    deleted_At:   new Date().toISOString(),
  });
  saveTrashItems(items);
}

function removeFromTrashCache(fileId) {
  const items = getTrashItems().filter(i => i.id !== fileId);
  saveTrashItems(items);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function _esc(str = '') {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function _ext(item) {
  return (item.extension ?? '').replace(/^\./, '').toUpperCase();
}

// ── Render ────────────────────────────────────────────────────────────────────

function renderTrashList() {
  const tbody = document.getElementById('trashFileList');
  if (!tbody) return;

  const items = getTrashItems();

  _updateEmptyState(items.length === 0);

  if (!items.length) {
    tbody.innerHTML = '';
    return;
  }

  tbody.innerHTML = items.map(item => {
    const ext = _ext(item);
    return `
      <tr id="trash_row_${item.id}">
        <td>
          <div class="d-flex align-items-center gap-2">
            ${fileIconHtml(ext, 'sm')}
            <span style="font-weight:500;font-size:13px">${_esc(item.file_Name)}</span>
          </div>
        </td>
        <td style="color:var(--fm-text-muted);font-size:13px">${ext || '—'}</td>
        <td style="color:var(--fm-text-muted);font-size:13px">${formatSize(item.file_Size)}</td>
        <td style="color:var(--fm-text-muted);font-size:13px">${formatDate(item.created_Date)}</td>
        <td style="color:var(--fm-text-muted);font-size:13px">${formatRelative(item.deleted_At)}</td>
        <td>
          <div class="d-flex gap-1">
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._trashRestore(${item.id})" title="Restore">
              <i class="bi bi-arrow-counterclockwise" style="font-size:12px"></i>
            </button>
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._trashDownload(${item.id},'${_esc(item.file_Name)}')"
                    title="Download before deleting">
              <i class="bi bi-download" style="font-size:12px"></i>
            </button>
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px;color:var(--fm-danger)"
                    onclick="window._trashPurge(${item.id},'${_esc(item.file_Name)}')"
                    title="Remove from trash list">
              <i class="bi bi-trash3" style="font-size:12px"></i>
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');

  _updateItemCount(items.length);
}

function _updateEmptyState(isEmpty) {
  document.getElementById('trashEmpty')?.classList.toggle('d-none', !isEmpty);
  document.getElementById('trashContent')?.classList.toggle('d-none', isEmpty);
}

function _updateItemCount(count) {
  const el = document.getElementById('trashItemCount');
  if (el) el.textContent = `${count} item${count !== 1 ? 's' : ''}`;
}

// ── Global handlers ───────────────────────────────────────────────────────────

window._trashRestore = async function(fileId) {
  const item = getTrashItems().find(i => i.id === fileId);
  const name = item?.file_Name ?? `File #${fileId}`;

  const ok = await toast.try(
    () => restoreFileFromTrash(fileId),
    'Restore failed'
  );

  if (ok !== null) {
    removeFromTrashCache(fileId);
    document.getElementById(`trash_row_${fileId}`)?.remove();
    renderTrashList();
    toast.success(`"${name}" restored to My Files.`);
    window._reloadCurrentFolder?.();
  }
};

window._trashDownload = async function(fileId, name) {
  const result = await toast.try(async () => {
    const resp = await downloadFile(fileId);
    await triggerDownload(resp, name);
  }, 'Download failed');
  if (result !== null) toast.success('Download started.');
};

window._trashPurge = function(fileId, name) {
  if (!confirm(`Remove "${name}" from the trash list?\n\nThis only clears the local record — the file is already soft-deleted on the server.`)) return;
  removeFromTrashCache(fileId);
  renderTrashList();
  toast.info(`"${name}" removed from trash list.`);
};

window._trashClearAll = function() {
  const count = getTrashItems().length;
  if (!count) return;
  if (!confirm(`Clear all ${count} items from the trash list?\n\nThis only clears the local record.`)) return;
  saveTrashItems([]);
  renderTrashList();
  toast.info('Trash list cleared.');
};

// Expose so fileGrid.js can push deleted files here
window._onFileTrashed = addToTrashCache;

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Wires the Trash page controls and renders the current trash list.
 * Call once from main.js after DOMContentLoaded.
 */
export function initTrash() {
  document.getElementById('trashClearAllBtn')?.addEventListener('click', window._trashClearAll);

  // Initial render from cache
  renderTrashList();
}

/**
 * Reload/re-render the trash list — call when switching to this page.
 */
export function loadTrash() {
  renderTrashList();
}