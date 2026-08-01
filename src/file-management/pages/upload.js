/**
 * pages/upload.js
 * Drives the #page-upload panel.
 *
 * Three tabs — all wired to real API calls:
 *
 *  Tab 1 — Single / Multiple  (shared upload zone + #uploadList progress items)
 *    POST /api/files/upload          — UploadFileCommand
 *    POST /api/files/upload/multiple — UploadMultipleFilesCommand
 *    Fields: File (IFormFile), Company_Id, Folder_Id
 *
 *  Tab 2 — Chunk Upload
 *    POST /api/files/chunk-upload — UploadChunkCommand
 *    Fields: Chunk, ChunkNumber, TotalChunks, UploadGuid,
 *            FileName, TotalFileSize, Company_Id, Folder_Id
 *    Supports: Pause / Resume / Cancel
 *
 * UI elements (exact IDs from the HTML template):
 *   #uploadZone, #fileInput, #uploadList
 *   #chunkFileInput, #chunkInfo, #chunkFileName, #chunkFileSize
 *   #chunkProgress, #chunkPercent, #chunkStatus, #chunkFill
 *   #uploadTabSingle, #uploadTabChunk
 *   .fm-tab (3 tabs in #page-upload)
 */

import { uploadFile, uploadMultipleFiles, uploadChunk } from '../api/files.api.js';
import { getFolderTree } from '../api/folders.api.js';
import { store } from '../state/store.js';
import { formatSize, formatDate } from '../utils/formatters.js';
import { toast } from '../utils/toast.js';
import { logActivity } from './dashboard.js';

// ── Constants ─────────────────────────────────────────────────────────────────
const CHUNK_SIZE = 5 * 1024 * 1024;   // 5 MB per chunk — matches backend hint

// ── Upload mode: 'single' | 'multiple' ───────────────────────────────────────
let _uploadMode = 'single';

// ── Chunk upload state ────────────────────────────────────────────────────────
/** @type {File|null} */       let _chunkFile    = null;
/** @type {string|null} */     let _chunkGuid    = null;
/** @type {number} */          let _chunkTotal   = 0;
/** @type {number} */          let _chunkCurrent = 0;
/** @type {boolean} */         let _chunkPaused  = false;
/** @type {boolean} */         let _chunkCancelled = false;
/** @type {number|null} */     let _chunkFolderId = null;

// ── Tab switching ─────────────────────────────────────────────────────────────

/**
 * Shows the chosen upload tab and updates .fm-tab active states.
 * Matches the template's showUploadTab() behaviour exactly.
 * @param {'single'|'multiple'|'chunk'} tab
 */
export function showUploadTab(tab) {
  _uploadMode = tab === 'chunk' ? 'single' : tab;

  // Panel visibility
  const single = document.getElementById('uploadTabSingle');
  const chunk  = document.getElementById('uploadTabChunk');
  if (single) single.style.display = tab !== 'chunk' ? 'block' : 'none';
  if (chunk)  chunk.style.display  = tab === 'chunk' ? 'block' : 'none';

  // Tab highlight — 3 tabs in order: single(0), multiple(1), chunk(2)
  const tabs = document.querySelectorAll('#page-upload .fm-tab');
  const map  = { single: 0, multiple: 1, chunk: 2 };
  tabs.forEach((t, i) => t.classList.toggle('active', i === map[tab]));

  // Wire fileInput for multiple vs single
  const input = document.getElementById('fileInput');
  if (input) input.multiple = (tab === 'multiple');
}

// Expose for template inline onclick
window.showUploadTab = showUploadTab;

// ── Drag-drop zone ────────────────────────────────────────────────────────────

function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('uploadZone')?.classList.add('dragover');
}

function handleDragLeave() {
  document.getElementById('uploadZone')?.classList.remove('dragover');
}

function handleDrop(e) {
  e.preventDefault();
  document.getElementById('uploadZone')?.classList.remove('dragover');
  handleFileSelect(e.dataTransfer.files);
}

window.handleDragOver  = handleDragOver;
window.handleDragLeave = handleDragLeave;
window.handleDrop      = handleDrop;

// ── File selection & upload queue ─────────────────────────────────────────────

/**
 * Called when files are selected via input or drag-drop.
 * Appends a progress item for each file, then uploads immediately.
 * @param {FileList|File[]} fileList
 */
export function handleFileSelect(fileList) {
  const files = Array.from(fileList ?? []);
  if (!files.length) return;

  const list     = document.getElementById('uploadList');
  const folderId = _getSelectedFolderId();

  if (_uploadMode === 'multiple' && files.length > 1) {
    _uploadMultiple(files, folderId, list);
  } else {
    files.forEach(file => _uploadSingle(file, folderId, list));
  }
}

window.handleFileSelect = handleFileSelect;

// ── Single upload — POST /api/files/upload ────────────────────────────────────

async function _uploadSingle(file, folderId, list) {
  const itemId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const item   = _createProgressItem(itemId, file.name, file.size);
  list?.appendChild(item);

  _setItemState(itemId, 'uploading', `${formatSize(file.size)} · Uploading…`);

  // Real API call — POST /api/files/upload
  const fileId = await toast.try(
    () => uploadFile(file, folderId),
    `Upload failed: ${file.name}`
  );

  if (fileId !== null) {
    _setItemState(itemId, 'done', `${formatSize(file.size)} · Uploaded ✓  (File_Id: ${fileId})`);
    _setProgressBar(itemId, 100);
    logActivity('bi-cloud-upload-fill', 'ft-doc', `Uploaded: ${file.name}`);
    window._reloadCurrentFolder?.();
  } else {
    _setItemState(itemId, 'error', `${formatSize(file.size)} · Upload failed`);
  }
}

// ── Multiple upload — POST /api/files/upload/multiple ─────────────────────────

async function _uploadMultiple(files, folderId, list) {
  const itemId = `up_${Date.now()}_multi`;
  const names  = files.map(f => f.name).join(', ');
  const total  = files.reduce((s, f) => s + f.size, 0);
  const item   = _createProgressItem(itemId, `${files.length} files`, total);
  list?.appendChild(item);

  _setItemState(itemId, 'uploading', `${formatSize(total)} · Uploading ${files.length} files…`);

  // POST /api/files/upload/multiple — UploadMultipleFilesCommand
  const fileIds = await toast.try(
    () => uploadMultipleFiles(files, folderId),
    'Batch upload failed'
  );

  if (fileIds !== null) {
    _setItemState(itemId, 'done',
      `${formatSize(total)} · ${fileIds.length} files uploaded ✓`);
    _setProgressBar(itemId, 100);
    logActivity('bi-files', 'ft-doc', `Uploaded ${fileIds.length} files`);
    window._reloadCurrentFolder?.();
  } else {
    _setItemState(itemId, 'error', `${formatSize(total)} · Upload failed`);
  }
}

// Called by the "Upload Files" button — starts upload for any already-queued files
window.startUpload = function() {
  const input = document.getElementById('fileInput');
  if (input?.files?.length) {
    handleFileSelect(input.files);
  } else {
    document.getElementById('fileInput')?.click();
  }
};

// ── Chunk upload ──────────────────────────────────────────────────────────────

/**
 * Called when a file is selected in the chunk tab.
 * Prepares UI state for chunk upload — does NOT start uploading yet.
 * Matches the template's setupChunkUpload() exactly.
 * @param {File} file
 */
export function setupChunkUpload(file) {
  if (!file) return;

  _chunkFile     = file;
  _chunkGuid     = null;        // generated fresh on startChunkUpload
  _chunkTotal    = Math.ceil(file.size / CHUNK_SIZE);
  _chunkCurrent  = 0;
  _chunkPaused   = false;
  _chunkCancelled = false;
  _chunkFolderId = _getSelectedFolderId();

  // Update UI
  _el('chunkFileName').textContent = file.name;
  _el('chunkFileSize').textContent = formatSize(file.size);
  _el('chunkProgress').textContent = `Chunk: 0 / ${_chunkTotal}`;
  _el('chunkPercent').textContent  = '0%';
  _el('chunkFill').style.width     = '0%';
  _setChunkStatus('Ready', 'fm-badge-blue');
  _el('chunkInfo').style.display   = 'block';
}

window.setupChunkUpload = setupChunkUpload;

/**
 * Starts (or resumes) the chunk upload sequence.
 * Sends one chunk at a time — POST /api/files/chunk-upload per chunk.
 * UploadChunkCommand fields: Chunk, ChunkNumber, TotalChunks, UploadGuid,
 *                            FileName, TotalFileSize, Company_Id, Folder_Id
 */
export async function startChunkUpload() {
  if (!_chunkFile || _chunkTotal === 0) return;

  // Generate a stable GUID for this session (used to correlate chunks server-side)
  if (!_chunkGuid) _chunkGuid = crypto.randomUUID();

  _chunkPaused    = false;
  _chunkCancelled = false;
  _setChunkStatus('Uploading', 'fm-badge-amber');

  while (_chunkCurrent < _chunkTotal) {
    if (_chunkPaused)    { _setChunkStatus('Paused', 'fm-badge-amber'); return; }
    if (_chunkCancelled) { _setChunkStatus('Cancelled', 'fm-badge-red'); return; }

    const start = _chunkCurrent * CHUNK_SIZE;
    const end   = Math.min(start + CHUNK_SIZE, _chunkFile.size);
    const slice = _chunkFile.slice(start, end);

    // POST /api/files/chunk-upload
    const result = await toast.try(
      () => uploadChunk({
        chunk:         slice,
        chunkNumber:   _chunkCurrent + 1,
        totalChunks:   _chunkTotal,
        uploadGuid:    _chunkGuid,
        fileName:      _chunkFile.name,
        totalFileSize: _chunkFile.size,
        folderId:      _chunkFolderId,
      }),
      `Chunk ${_chunkCurrent + 1} failed`
    );

    if (result === null) {
      // API error — stop and allow resume
      _setChunkStatus('Error — click Start to retry', 'fm-badge-red');
      return;
    }

    _chunkCurrent++;
    const pct = Math.round((_chunkCurrent / _chunkTotal) * 100);

    _el('chunkProgress').textContent = `Chunk: ${_chunkCurrent} / ${_chunkTotal}`;
    _el('chunkPercent').textContent  = `${pct}%`;
    _el('chunkFill').style.width     = `${pct}%`;

    // Final chunk — backend merges all chunks and returns fileId
    if (_chunkCurrent === _chunkTotal) {
      const finalId = typeof result === 'number' ? result : null;
      _setChunkStatus('Complete ✓', 'fm-badge-green');
      toast.success(`"${_chunkFile.name}" fully uploaded${finalId ? ` (File_Id: ${finalId})` : ''}.`);
      logActivity('bi-layers-fill', 'ft-doc', `Chunk upload complete: ${_chunkFile.name}`);
      window._reloadCurrentFolder?.();
    }
  }
}

export function pauseChunkUpload() {
  _chunkPaused = true;
  // Status is set when the loop detects the pause flag
}

export function cancelChunkUpload() {
  _chunkCancelled = true;
  _chunkCurrent   = 0;
  _chunkGuid      = null;
  _el('chunkFill').style.width     = '0%';
  _el('chunkProgress').textContent = `Chunk: 0 / ${_chunkTotal}`;
  _el('chunkPercent').textContent  = '0%';
  _setChunkStatus('Cancelled', 'fm-badge-red');
}

window.startChunkUpload  = startChunkUpload;
window.pauseChunkUpload  = pauseChunkUpload;
window.cancelChunkUpload = cancelChunkUpload;

// ── Folder picker ─────────────────────────────────────────────────────────────

/**
 * Populates the destination folder <select> from the real API.
 * Fetches GET /api/folders/tree and flattens to option list.
 */
async function _populateFolderSelect() {
  const select = document.getElementById('uploadFolderSelect');
  if (!select) return;

  const tree = await toast.try(() => getFolderTree(), 'Could not load folders');
  if (!tree) return;

  const opts = _flattenTree(tree, 0)
    .map(f => `<option value="${f.id}">${'–'.repeat(f.level)} ${_esc(f.name)}</option>`)
    .join('');

  select.innerHTML = `<option value="">/ (Root)</option>${opts}`;
}

function _flattenTree(nodes, level) {
  const result = [];
  (nodes ?? []).forEach(n => {
    const id   = n.id ?? n.Id;
    const name = n.folder_Name ?? n.Folder_Name ?? '';
    result.push({ id, name, level });
    result.push(..._flattenTree(n.children ?? [], level + 1));
  });
  return result;
}

function _getSelectedFolderId() {
  const val = document.getElementById('uploadFolderSelect')?.value;
  return val ? Number(val) : null;
}

// ── Progress item UI helpers ──────────────────────────────────────────────────

function _createProgressItem(id, name, size) {
  const div = document.createElement('div');
  div.className = 'upload-progress-item';
  div.id = id;
  div.innerHTML = `
    <div class="d-flex justify-content-between mb-1">
      <div>
        <div class="filename">${_esc(name)}</div>
        <div class="filesize" id="sub_${id}">${formatSize(size)} · Queued…</div>
      </div>
      <span class="fm-badge fm-badge-amber uploading" id="badge_${id}">Queued</span>
    </div>
    <div class="progress mt-1" style="height:4px">
      <div class="progress-bar bg-primary" id="pb_${id}"
           style="width:0%;transition:width .25s" role="progressbar"></div>
    </div>`;
  return div;
}

/** @param {'uploading'|'done'|'error'} state */
function _setItemState(id, state, subText) {
  const badge = document.getElementById(`badge_${id}`);
  const sub   = document.getElementById(`sub_${id}`);
  if (sub)   sub.textContent = subText;
  if (!badge) return;

  const map = {
    uploading: ['Uploading', 'fm-badge-blue uploading'],
    done:      ['Done ✓',   'fm-badge-green'],
    error:     ['Failed',   'fm-badge-red'],
  };
  const [text, cls] = map[state] ?? ['…', 'fm-badge-gray'];
  badge.textContent = text;
  badge.className   = `fm-badge ${cls}`;
}

function _setProgressBar(id, pct) {
  const pb = document.getElementById(`pb_${id}`);
  if (pb) pb.style.width = `${pct}%`;
}

function _setChunkStatus(text, cls) {
  const el = _el('chunkStatus');
  if (!el) return;
  el.textContent = text;
  el.className   = `fm-badge ${cls}`;
}

function _el(id) { return document.getElementById(id); }

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Wires all upload page event listeners.
 * Call once from main.js after DOMContentLoaded.
 */
export function initUploadPage() {
  // Tab buttons — replace inline onclick with bound listeners
  const pageTabs = document.querySelectorAll('#page-upload .fm-tab');
  const tabNames = ['single', 'multiple', 'chunk'];
  pageTabs.forEach((tab, i) => {
    tab.removeAttribute('onclick');
    tab.addEventListener('click', () => showUploadTab(tabNames[i]));
  });

  // File input (hidden) → triggers file select handler
  document.getElementById('fileInput')?.addEventListener('change', function () {
    handleFileSelect(this.files);
    this.value = ''; // reset so same file can be re-selected
  });

  // Chunk file input
  document.getElementById('chunkFileInput')?.addEventListener('change', function () {
    setupChunkUpload(this.files[0] ?? null);
  });

  // Chunk action buttons — replace inline onclicks
  _bindBtn('startChunkUpload',  startChunkUpload);
  _bindBtn('pauseChunkUpload',  pauseChunkUpload);
  _bindBtn('cancelChunkUpload', cancelChunkUpload);

  // Also rebind via onclick attribute strings present in the template
  document.querySelectorAll('#page-upload button[onclick]').forEach(btn => {
    const oc = btn.getAttribute('onclick') ?? '';
    if (oc.includes('startChunkUpload'))  { btn.removeAttribute('onclick'); btn.addEventListener('click', startChunkUpload); }
    if (oc.includes('pauseChunkUpload'))  { btn.removeAttribute('onclick'); btn.addEventListener('click', pauseChunkUpload); }
    if (oc.includes('cancelChunkUpload')) { btn.removeAttribute('onclick'); btn.addEventListener('click', cancelChunkUpload); }
    if (oc.includes('startUpload'))       { btn.removeAttribute('onclick'); btn.addEventListener('click', window.startUpload); }
  });

  // Load folder options
  _populateFolderSelect();

  // Start in single-tab state
  showUploadTab('single');
}

function _bindBtn(fnName, handler) {
  // Find button with matching onclick text
  document.querySelector(`[onclick*="${fnName}"]`)?.addEventListener('click', handler);
}

function _esc(str = '') {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}