/**
 * pages/shared.js
 * Shared page — shows files the current user has shared externally (via share links)
 * and files that have been shared with other users (FilePermissions).
 *
 * Backend reality:
 *   - There is no dedicated GET /api/shared endpoint yet.
 *   - We load all active files via searchFiles and cross-reference the client-side
 *     share log (localStorage) that is populated whenever generateShareLink or
 *     shareFileWithUser is called through the modals/contextMenu.
 *   - This gives instant UI without waiting for a backend endpoint to be added.
 *     When the backend adds GET /api/files/shared it can replace loadSharedFiles().
 */

import { searchFiles, generateShareLink, triggerDownload, downloadFile } from '../api/files.api.js';
import { formatSize, formatDate, formatRelative } from '../utils/formatters.js';
import { fileIconHtml } from '../utils/fileIcons.js';
import { toast } from '../utils/toast.js';
import { showPage } from '../components/sidebar.js';

const SHARED_KEY = 'fm_shared_items'; // localStorage key

// ── Local shared cache ────────────────────────────────────────────────────────
// Stores { id, file_Name, file_Size, extension, created_Date, shared_At, link?, sharedWith? }

function getSharedItems() {
  try {
    return JSON.parse(localStorage.getItem(SHARED_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveSharedItems(items) {
  localStorage.setItem(SHARED_KEY, JSON.stringify(items));
}

/**
 * Call this whenever a share link is generated or a file is shared with a user.
 * Exported for use by shareModal.js / contextMenu.js.
 */
export function addToSharedCache(file, { link = null, sharedWith = null } = {}) {
  const items = getSharedItems();
  const id = file.id ?? file.Id;

  // Update existing entry or add new one
  const existing = items.find(i => i.id === id);
  if (existing) {
    if (link)        existing.link       = link;
    if (sharedWith)  existing.sharedWith = sharedWith;
    existing.shared_At = new Date().toISOString();
  } else {
    items.unshift({
      id,
      file_Name:    file.file_Name    ?? file.File_Name    ?? '',
      file_Size:    file.file_Size    ?? file.File_Size    ?? 0,
      extension:    file.extension    ?? file.Extension    ?? '',
      created_Date: file.created_Date ?? file.Created_Date ?? '',
      shared_At:    new Date().toISOString(),
      link:         link       ?? null,
      sharedWith:   sharedWith ?? null,
    });
  }
  saveSharedItems(items);
}

// Expose globally so modals/context menus can call it
window._onFileShared = addToSharedCache;

// ── Helpers ───────────────────────────────────────────────────────────────────

function _esc(str = '') {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function _ext(item) {
  return (item.extension ?? '').replace(/^\./, '').toUpperCase();
}

// ── Render ────────────────────────────────────────────────────────────────────

function renderSharedList() {
  const tbody = document.getElementById('sharedFileList');
  if (!tbody) return;

  const items = getSharedItems();

  _updateEmptyState(items.length === 0);
  _updateItemCount(items.length);

  if (!items.length) {
    tbody.innerHTML = '';
    return;
  }

  tbody.innerHTML = items.map(item => {
    const ext    = _ext(item);
    const linkBadge = item.link
      ? `<span class="fm-badge" style="background:#e0f2fe;color:#0369a1;font-size:10px">
           <i class="bi bi-link-45deg"></i> Link
         </span>`
      : '';
    const userBadge = item.sharedWith
      ? `<span class="fm-badge" style="background:#f0fdf4;color:#15803d;font-size:10px">
           <i class="bi bi-person"></i> User
         </span>`
      : '';

    return `
      <tr id="shared_row_${item.id}">
        <td>
          <div class="d-flex align-items-center gap-2">
            ${fileIconHtml(ext, 'sm')}
            <span style="font-weight:500;font-size:13px">${_esc(item.file_Name)}</span>
          </div>
        </td>
        <td style="color:var(--fm-text-muted);font-size:13px">${ext || '—'}</td>
        <td style="color:var(--fm-text-muted);font-size:13px">${formatSize(item.file_Size)}</td>
        <td>
          <div class="d-flex gap-1 flex-wrap">${linkBadge}${userBadge}</div>
        </td>
        <td style="color:var(--fm-text-muted);font-size:13px">${formatRelative(item.shared_At)}</td>
        <td>
          <div class="d-flex gap-1">
            ${item.link ? `
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._sharedCopyLink(${item.id})" title="Copy share link">
              <i class="bi bi-clipboard" style="font-size:12px"></i>
            </button>` : `
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._sharedGenerateLink(${item.id})" title="Generate link">
              <i class="bi bi-link-45deg" style="font-size:12px"></i>
            </button>`}
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._sharedDownload(${item.id},'${_esc(item.file_Name)}')"
                    title="Download">
              <i class="bi bi-download" style="font-size:12px"></i>
            </button>
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px;color:var(--fm-danger)"
                    onclick="window._sharedRemove(${item.id},'${_esc(item.file_Name)}')"
                    title="Remove from shared list">
              <i class="bi bi-x-lg" style="font-size:11px"></i>
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

function _updateEmptyState(isEmpty) {
  document.getElementById('sharedEmpty')?.classList.toggle('d-none', !isEmpty);
  document.getElementById('sharedContent')?.classList.toggle('d-none', isEmpty);
}

function _updateItemCount(count) {
  const el = document.getElementById('sharedItemCount');
  if (el) el.textContent = `${count} item${count !== 1 ? 's' : ''}`;
}

// ── Global handlers ───────────────────────────────────────────────────────────

window._sharedCopyLink = async function(fileId) {
  const item = getSharedItems().find(i => i.id === fileId);
  if (!item?.link) return;
  try {
    await navigator.clipboard.writeText(item.link);
    toast.success('Share link copied to clipboard!');
  } catch {
    toast.info(`Link: ${item.link}`);
  }
};

window._sharedGenerateLink = async function(fileId) {
  const item = getSharedItems().find(i => i.id === fileId);
  const link = await toast.try(
    () => generateShareLink(fileId),
    'Could not generate link'
  );
  if (!link) return;

  // Update cache with the new link
  if (item) {
    item.link = link;
    saveSharedItems(getSharedItems().map(i => i.id === fileId ? { ...i, link } : i));
    renderSharedList();
  }

  try {
    await navigator.clipboard.writeText(link);
    toast.success('Share link generated and copied!');
  } catch {
    toast.info(`Link: ${link}`);
  }
};

window._sharedDownload = async function(fileId, name) {
  const result = await toast.try(async () => {
    const resp = await downloadFile(fileId);
    await triggerDownload(resp, name);
  }, 'Download failed');
  if (result !== null) toast.success('Download started.');
};

window._sharedRemove = function(fileId, name) {
  if (!confirm(`Remove "${name}" from your shared list? The file itself won't be affected.`)) return;
  const items = getSharedItems().filter(i => i.id !== fileId);
  saveSharedItems(items);
  renderSharedList();
  toast.info(`"${name}" removed from shared list.`);
};

// ── Search / filter ───────────────────────────────────────────────────────────

function initSearchBar() {
  const input = document.getElementById('sharedSearchInput');
  if (!input) return;

  input.addEventListener('input', () => {
    const term  = input.value.toLowerCase().trim();
    const tbody = document.getElementById('sharedFileList');
    if (!tbody) return;

    tbody.querySelectorAll('tr').forEach(row => {
      const name = row.querySelector('span[style*="font-weight"]')?.textContent?.toLowerCase() ?? '';
      row.style.display = !term || name.includes(term) ? '' : 'none';
    });
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Wires the Shared page and renders the current shared list.
 * Call once from main.js after DOMContentLoaded.
 */
export function initShared() {
  initSearchBar();
  document.getElementById('sharedGoFilesBtn')?.addEventListener('click', () => showPage('files'));
  renderSharedList();
}

/**
 * Re-render when switching to this page.
 */
export function loadShared() {
  renderSharedList();
}