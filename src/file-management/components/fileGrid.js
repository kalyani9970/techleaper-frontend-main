/**
 * components/fileGrid.js
 * Renders both the grid view (#fileGrid) and list view (#fileListBody).
 * Matches the exact .file-card / .file-list-table HTML from the template.
 * Wires all file actions to real API calls.
 */

import { deleteFile, downloadFile, copyFile, triggerDownload } from '../api/files.api.js';
import {
  store, storeSet, subscribe, toggleSelect, clearSelection,
} from '../state/store.js';
import { fileIconHtml, getFileIcon } from '../utils/fileIcons.js';
import { formatSize, formatDate, truncateFilename } from '../utils/formatters.js';
import { toast } from '../utils/toast.js';
import { showPage } from './sidebar.js';

// Forward declarations — set by modals/previewModal.js and modals/shareModal.js
// to avoid circular imports.
export let openPreview  = (file) => toast.info('Preview not yet initialised.');
export let openShare    = (file) => toast.info('Share not yet initialised.');
export let openRename   = (file) => toast.info('Rename not yet initialised.');
export let openMove     = (file) => toast.info('Move not yet initialised.');
export let openVersions = (file) => toast.info('Versions not yet initialised.');

export function setPreviewHandler(fn)  { openPreview  = fn; }
export function setShareHandler(fn)    { openShare    = fn; }
export function setRenameHandler(fn)   { openRename   = fn; }
export function setMoveHandler(fn)     { openMove     = fn; }
export function setVersionsHandler(fn) { openVersions = fn; }

// ── Grid view ─────────────────────────────────────────────────────────────────

export function renderFileGrid() {
  const container = document.getElementById('fileGrid');
  if (!container) return;

  const files = store.files;
  const selected = store.selectedFiles;
  const starred  = store.starredIds;

  if (!files.length) {
    container.innerHTML = `
      <div style="color:var(--fm-text-muted);font-size:13px;padding:8px 0 24px;grid-column:1/-1;">
        No files in this folder yet. <a href="#" onclick="window._showUploadPage()">Upload some files</a>.
      </div>`;
    return;
  }

  container.innerHTML = files.map(f => {
    const id   = f.id ?? f.Id;
    const name = f.file_Name ?? f.File_Name ?? '';
    const ext  = f.extension ?? f.Extension ?? '';
    const size = f.file_Size ?? f.File_Size ?? 0;
    const date = f.created_Date ?? f.Created_Date ?? '';
    const isSel  = selected.has(id);
    const isStar = starred.has(id);

    const thumb = fileIconHtml(ext, 'lg');
    const disp  = truncateFilename(name, 22);

    return `
      <div class="file-card ${isSel ? 'selected' : ''}" id="fc_${id}"
           onclick="window._fileSelect(${id}, event)"
           ondblclick="window._filePreview(${id})"
           oncontextmenu="window._fileCtx(event, ${id})">
        <span class="check-badge">
          <i class="bi bi-check-circle-fill text-primary" style="font-size:16px"></i>
        </span>
        ${thumb}
        <div class="file-name" title="${_esc(name)}">${_esc(disp)}</div>
        <div class="file-size">${formatSize(size)}</div>
        <div class="file-menu dropdown">
          <button class="btn btn-sm p-0" data-bs-toggle="dropdown"
                  onclick="event.stopPropagation()" title="Options">
            <i class="bi bi-three-dots" style="font-size:13px;color:var(--fm-text-muted)"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-end" style="font-size:13px;min-width:150px">
            <li><a class="dropdown-item" onclick="window._filePreview(${id})">
              <i class="bi bi-eye me-2"></i>Preview</a></li>
            <li><a class="dropdown-item" onclick="window._fileDownload(${id}, '${_esc(name)}')">
              <i class="bi bi-download me-2"></i>Download</a></li>
            <li><a class="dropdown-item" onclick="window._fileShare(${id})">
              <i class="bi bi-share me-2"></i>Share</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item" onclick="window._fileRename(${id})">
              <i class="bi bi-pencil me-2"></i>Rename</a></li>
            <li><a class="dropdown-item" onclick="window._fileMove(${id})">
              <i class="bi bi-arrows-move me-2"></i>Move to</a></li>
            <li><a class="dropdown-item" onclick="window._fileCopy(${id})">
              <i class="bi bi-copy me-2"></i>Copy</a></li>
            <li><a class="dropdown-item" onclick="window._fileVersions(${id})">
              <i class="bi bi-clock-history me-2"></i>Versions</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item text-danger" onclick="window._fileDelete(${id}, '${_esc(name)}')">
              <i class="bi bi-trash3 me-2"></i>Delete</a></li>
          </ul>
        </div>
      </div>`;
  }).join('');
}

// ── List view ─────────────────────────────────────────────────────────────────

export function renderFileList() {
  const tbody = document.getElementById('fileListBody');
  if (!tbody) return;

  const files    = store.files;
  const selected = store.selectedFiles;
  const starred  = store.starredIds;

  if (!files.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:var(--fm-text-muted);font-size:13px;padding:16px">No files found.</td></tr>`;
    return;
  }

  tbody.innerHTML = files.map(f => {
    const id   = f.id ?? f.Id;
    const name = f.file_Name ?? f.File_Name ?? '';
    const ext  = (f.extension ?? f.Extension ?? '').replace(/^\./, '');
    const size = f.file_Size ?? f.File_Size ?? 0;
    const date = f.created_Date ?? f.Created_Date ?? '';
    const isSel  = selected.has(id);
    const isStar = starred.has(id);

    const iconHtml = fileIconHtml(ext, 'sm');

    return `
      <tr class="${isSel ? 'selected' : ''}" id="fl_${id}">
        <td>
          <input type="checkbox" ${isSel ? 'checked' : ''}
                 onchange="window._fileCheckbox(${id}, this)">
        </td>
        <td>
          <div class="d-flex align-items-center gap-2">
            ${iconHtml}
            <span style="font-weight:500">${_esc(name)}</span>
            ${isStar ? '<i class="bi bi-star-fill text-warning" style="font-size:11px"></i>' : ''}
          </div>
        </td>
        <td style="color:var(--fm-text-muted)">${formatDate(date)}</td>
        <td style="color:var(--fm-text-muted)">${formatSize(size)}</td>
        <td><span class="fm-badge fm-badge-gray">${_esc(ext.toUpperCase())}</span></td>
        <td>
          <div class="d-flex gap-1">
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._filePreview(${id})" title="Preview">
              <i class="bi bi-eye" style="font-size:12px"></i></button>
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._fileDownload(${id}, '${_esc(name)}')" title="Download">
              <i class="bi bi-download" style="font-size:12px"></i></button>
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px"
                    onclick="window._fileShare(${id})" title="Share">
              <i class="bi bi-share" style="font-size:12px"></i></button>
            <button class="fm-btn-icon" style="width:26px;height:26px;border-radius:6px;color:var(--fm-danger)"
                    onclick="window._fileDelete(${id}, '${_esc(name)}')" title="Delete">
              <i class="bi bi-trash3" style="font-size:12px"></i></button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

// ── Selection toolbar ─────────────────────────────────────────────────────────

function updateSelectionToolbar() {
  const toolbar = document.getElementById('selectionToolbar');
  const count   = document.getElementById('selCount');
  if (!toolbar || !count) return;

  const size = store.selectedFiles.size;
  count.textContent = `${size} selected`;
  toolbar.classList.toggle('show', size > 0);
}

// ── View toggle ───────────────────────────────────────────────────────────────

export function setView(view) {
  storeSet({ currentView: view });
  document.getElementById('fileGrid').style.display  = view === 'grid' ? 'grid'  : 'none';
  document.getElementById('fileList').style.display  = view === 'list' ? 'block' : 'none';
  document.getElementById('gridViewBtn').classList.toggle('active', view === 'grid');
  document.getElementById('listViewBtn').classList.toggle('active', view === 'list');
}

// ── Global handlers ───────────────────────────────────────────────────────────

function _fileById(id) {
  return store.files.find(f => (f.id ?? f.Id) === id) ?? null;
}

window._fileSelect = function(id, event) {
  if (event.target.closest('.dropdown')) return; // let dropdown open
  toggleSelect(id);
};

window._fileCheckbox = function(id, checkbox) {
  const sel = new Set(store.selectedFiles);
  if (checkbox.checked) sel.add(id);
  else sel.delete(id);
  storeSet({ selectedFiles: sel });
};

window._filePreview = function(id) {
  const file = _fileById(id);
  if (file) openPreview(file);
};

window._fileShare = function(id) {
  const file = _fileById(id);
  if (file) openShare(file);
};

window._fileRename = function(id) {
  const file = _fileById(id);
  if (file) openRename(file);
};

window._fileMove = function(id) {
  const file = _fileById(id);
  if (file) openMove(file);
};

window._fileVersions = function(id) {
  const file = _fileById(id);
  if (file) openVersions(file);
};

window._fileDownload = async function(id, name) {
  const result = await toast.try(
    async () => {
      const response = await downloadFile(id);
      await triggerDownload(response, name);
    },
    'Download failed'
  );
  if (result !== null) toast.success('Download started.');
};

window._fileCopy = async function(id) {
  const file = _fileById(id);
  const newId = await toast.try(
    () => copyFile(id, store.currentFolderId),
    'Copy failed'
  );
  if (newId !== null) {
    toast.success(`"${file?.file_Name ?? 'File'}" copied.`);
    window._reloadCurrentFolder?.();
  }
};

window._fileDelete = async function(id, name) {
  if (!confirm(`Delete "${name}"? It will be moved to Recycle Bin.`)) return;

  // Capture the file object BEFORE removing it from the store
  const file = _fileById(id);

  const ok = await toast.try(
    () => deleteFile(id),
    'Delete failed'
  );

  if (ok !== null) {
    toast.success(`"${name}" moved to Recycle Bin.`);

    // FIX: window._onFileTrashed was never called, so deleted files never appeared
    // in the Trash page (trash.js maintains a localStorage cache populated here).
    if (file) {
      window._onFileTrashed?.(file);
    }

    window._reloadCurrentFolder?.();
  }
};

window._fileCtx = function(event, id) {
  storeSet({ contextTarget: _fileById(id) });
  window._showContextMenu?.(event);
};

window._showUploadPage = function() {
  showPage('upload');
};

// ── Select-all checkbox ───────────────────────────────────────────────────────

export function toggleSelectAll(checkbox) {
  const allIds = store.files.map(f => f.id ?? f.Id);
  const sel = checkbox.checked ? new Set(allIds) : new Set();
  storeSet({ selectedFiles: sel });
}

// ── Init ──────────────────────────────────────────────────────────────────────

export function initFileGrid() {
  // Re-render both views when files or selection changes
  subscribe('files',         () => { renderFileGrid(); renderFileList(); });
  subscribe('selectedFiles', () => {
    renderFileGrid();
    renderFileList();
    updateSelectionToolbar();
  });
  subscribe('starredIds', () => { renderFileGrid(); renderFileList(); });

  // Wire view toggle buttons
  document.getElementById('gridViewBtn')?.addEventListener('click', () => setView('grid'));
  document.getElementById('listViewBtn')?.addEventListener('click', () => setView('list'));

  // Wire select-all checkbox
  document.getElementById('checkAll')?.addEventListener('change', function() {
    toggleSelectAll(this);
  });

  // Wire selection toolbar bulk actions
  document.querySelector('.fm-sel-btn[onclick*="clearSelection"]')
    ?.addEventListener('click', clearSelection);
}

function _esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, "\\'");
}