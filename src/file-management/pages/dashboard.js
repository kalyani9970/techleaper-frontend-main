/**
 * pages/dashboard.js
 * Drives the #page-dashboard panel.
 *
 * Responsibilities:
 *  1. Stat cards — Total Files, Folders, Shared Files, Storage Used
 *     (computed from GET /api/files/search + GET /api/folders/tree)
 *  2. Recent Files table — #recentFilesTable (last 6 files by created_Date)
 *  3. Activity Log — #activityList (rendered from store.files action history)
 *  4. Storage donut SVG — updated from real file size totals
 *  5. Sidebar storage bar — #storageUsed / .fm-storage-fill
 *
 * All data comes from the real API via existing api/files.api.js +
 * api/folders.api.js. No mock data.
 *
 * FIX: _setStatValue() was referencing IDs 'dashStatFiles', 'dashStatFolders',
 *      'dashStatStorage', 'dashStatShared' — none of which exist in the HTML shell.
 *      The shell uses 'dashTotalFiles', 'dashTotalFolders', 'dashStorageUsed',
 *      'dashSharedFiles'. These IDs are now corrected so stat cards display live data.
 */

import { searchFiles } from '../api/files.api.js';
import { getFolders, getFolderTree } from '../api/folders.api.js';
import { store, storeSet, subscribe } from '../state/store.js';
import { fileIconHtml } from '../utils/fileIcons.js';
import { formatSize, formatDate, formatRelative } from '../utils/formatters.js';
import { toast } from '../utils/toast.js';
import { showPage } from '../components/sidebar.js';

// ── Storage quota (GB) — adjust to match your backend StorageConfig ────────────
const STORAGE_QUOTA_BYTES = 50 * 1024 ** 3; // 50 GB

// ── Activity log (client-side ring buffer — last 20 actions) ─────────────────
/** @type {{ icon: string, cls: string, text: string, time: Date }[]} */
const _activityLog = [];

/**
 * Push an action into the activity log ring buffer.
 * Called from files.js / upload.js whenever an API action succeeds.
 * @param {string} icon   Bootstrap icon class e.g. 'bi-cloud-upload-fill'
 * @param {string} cls    ft-* colour class e.g. 'ft-doc'
 * @param {string} text   Human-readable description
 */
export function logActivity(icon, cls, text) {
  _activityLog.unshift({ icon, cls, text, time: new Date() });
  if (_activityLog.length > 20) _activityLog.pop();
  _renderActivityList();
}

// ── Stat card helpers ─────────────────────────────────────────────────────────

function _setStatValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/**
 * Recomputes all stat cards from store.files + store.folders.
 * Called on first load and whenever store.files changes.
 *
 * FIX: Element IDs corrected to match the HTML shell in main.js:
 *   'dashStatFiles'    → 'dashTotalFiles'
 *   'dashStatFolders'  → 'dashTotalFolders'
 *   'dashStatStorage'  → 'dashStorageUsed'
 *   'dashStatShared'   → 'dashSharedFiles'
 */
function _updateStatCards() {
  const files   = store.files ?? [];
  const folders = store.folders ?? [];

  // ── Total Files
  _setStatValue('dashTotalFiles', files.length.toLocaleString());

  // ── Folders
  _setStatValue('dashTotalFolders', folders.length.toLocaleString());

  // ── Storage used
  const totalBytes = files.reduce((sum, f) => sum + (f.file_Size ?? f.File_Size ?? 0), 0);
  _setStatValue('dashStorageUsed', formatSize(totalBytes));

  // ── Shared (files that have been shared — approximated by storageType indicator)
  // In production: add GET /api/files/shared endpoint.
  // For now, count files with Storage_Type != 'local' as a proxy placeholder.
  const sharedCount = files.filter(f =>
    (f.storage_Type ?? f.Storage_Type ?? '').toLowerCase() !== 'local'
  ).length;
  _setStatValue('dashSharedFiles', sharedCount.toLocaleString());

  // ── Storage donut + sidebar bar
  _updateStorageVisuals(totalBytes);
}

// ── Storage visuals ───────────────────────────────────────────────────────────

/**
 * Updates the SVG donut arcs and the sidebar storage bar.
 * Breakdown: Documents, Images, Videos, Other — by extension group.
 */
function _updateStorageVisuals(totalBytes) {
  const files = store.files ?? [];

  // Bucket files by type
  const buckets = { documents: 0, images: 0, videos: 0, other: 0 };
  const imgExts  = new Set(['jpg','jpeg','png','gif','webp','svg','bmp']);
  const vidExts  = new Set(['mp4','mov','avi','mkv','webm']);
  const docExts  = new Set(['pdf','doc','docx','xls','xlsx','ppt','pptx','txt','csv','sql','json','md','html','js','ts','css']);

  files.forEach(f => {
    const ext   = (f.extension ?? f.Extension ?? '').replace(/^\./, '').toLowerCase();
    const bytes = f.file_Size ?? f.File_Size ?? 0;
    if (imgExts.has(ext))       buckets.images    += bytes;
    else if (vidExts.has(ext))  buckets.videos    += bytes;
    else if (docExts.has(ext))  buckets.documents += bytes;
    else                        buckets.other     += bytes;
  });

  const pct = totalBytes > 0
    ? Math.min(100, Math.round((totalBytes / STORAGE_QUOTA_BYTES) * 100))
    : 0;

  // ── Donut SVG arcs (r=46, circumference ≈ 289)
  const CIRC = 2 * Math.PI * 46; // ~289
  const _arc = (bytes) => totalBytes > 0 ? (bytes / totalBytes) * CIRC : 0;

  const docArc = _arc(buckets.documents);
  const imgArc = _arc(buckets.images);
  const vidArc = _arc(buckets.videos);
  const othArc = _arc(buckets.other);

  const donutEl = document.getElementById('dashDonut');
  if (donutEl) {
    donutEl.innerHTML = `
      <circle cx="60" cy="60" r="46" fill="none" stroke="var(--fm-border)" stroke-width="14"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#2563eb" stroke-width="14"
              stroke-dasharray="${docArc.toFixed(1)} ${(CIRC - docArc).toFixed(1)}"
              stroke-linecap="round" style="transform-origin:center;transform:rotate(-90deg)"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#10b981" stroke-width="14"
              stroke-dasharray="${imgArc.toFixed(1)} ${(CIRC - imgArc).toFixed(1)}"
              stroke-linecap="round"
              stroke-dashoffset="${-(docArc).toFixed(1)}"
              style="transform-origin:center;transform:rotate(-90deg)"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#ef4444" stroke-width="14"
              stroke-dasharray="${vidArc.toFixed(1)} ${(CIRC - vidArc).toFixed(1)}"
              stroke-linecap="round"
              stroke-dashoffset="${-(docArc + imgArc).toFixed(1)}"
              style="transform-origin:center;transform:rotate(-90deg)"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#f59e0b" stroke-width="14"
              stroke-dasharray="${othArc.toFixed(1)} ${(CIRC - othArc).toFixed(1)}"
              stroke-linecap="round"
              stroke-dashoffset="${-(docArc + imgArc + vidArc).toFixed(1)}"
              style="transform-origin:center;transform:rotate(-90deg)"/>`;
  }

  // Centre % label
  const pctEl = document.getElementById('dashDonutPct');
  if (pctEl) pctEl.textContent = `${pct}%`;

  // Breakdown legend labels
  const id = (key) => document.getElementById(`dashStorage_${key}`);
  if (id('docs'))  id('docs').textContent  = formatSize(buckets.documents);
  if (id('imgs'))  id('imgs').textContent  = formatSize(buckets.images);
  if (id('vids'))  id('vids').textContent  = formatSize(buckets.videos);
  if (id('other')) id('other').textContent = formatSize(buckets.other);

  // Sidebar bar (.fm-storage-fill) + text
  const fill = document.querySelector('.fm-storage-fill');
  if (fill) fill.style.width = `${pct}%`;
  const label = document.querySelector('.fm-storage-label span:last-child');
  if (label) label.textContent = `${formatSize(totalBytes)} / ${formatSize(STORAGE_QUOTA_BYTES)}`;
}

// ── Recent Files table ────────────────────────────────────────────────────────

/**
 * Renders the last 6 files (by Created_Date) into #recentFilesTable.
 * Table columns: Name, Modified, Size, Type — matches template thead.
 */
function _renderRecentFilesTable() {
  const tbody = document.getElementById('recentFilesTable');
  if (!tbody) return;

  const files = [...(store.files ?? [])]
    .sort((a, b) => {
      const da = new Date(a.created_Date ?? a.Created_Date ?? 0);
      const db = new Date(b.created_Date ?? b.Created_Date ?? 0);
      return db - da;
    })
    .slice(0, 6);

  if (!files.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="color:var(--fm-text-muted);font-size:13px;padding:16px">
      No files yet. <a href="#" onclick="window._showUploadPage()">Upload your first file</a>.
    </td></tr>`;
    return;
  }

  tbody.innerHTML = files.map(f => {
    const name = f.file_Name ?? f.File_Name ?? '';
    const ext  = (f.extension ?? f.Extension ?? '').replace(/^\./, '');
    const size = f.file_Size  ?? f.File_Size  ?? 0;
    const date = f.created_Date ?? f.Created_Date ?? '';
    const id   = f.id ?? f.Id;
    const iconHtml = fileIconHtml(ext, 'sm');

    return `
      <tr style="cursor:pointer" ondblclick="window._filePreview(${id})">
        <td>
          <div class="d-flex align-items-center gap-2">
            ${iconHtml}
            <span style="font-weight:500;font-size:13px">${_esc(name)}</span>
          </div>
        </td>
        <td style="color:var(--fm-text-muted);font-size:12px">${formatDate(date)}</td>
        <td style="color:var(--fm-text-muted);font-size:12px">${formatSize(size)}</td>
        <td>
          <span class="fm-badge fm-badge-gray">${_esc(ext.toUpperCase() || '—')}</span>
        </td>
      </tr>`;
  }).join('');
}

// ── Activity log ──────────────────────────────────────────────────────────────

function _renderActivityList() {
  const el = document.getElementById('activityList');
  if (!el) return;

  if (!_activityLog.length) {
    el.innerHTML = `<div style="font-size:13px;color:var(--fm-text-muted);padding:8px 0">
      No recent activity yet.
    </div>`;
    return;
  }

  el.innerHTML = _activityLog.slice(0, 4).map(a => `
    <div class="activity-item">
      <div class="activity-dot ${a.cls}">
        <i class="bi ${a.icon}"></i>
      </div>
      <div class="activity-info flex-fill">
        <div class="title">${_esc(a.text)}</div>
        <div class="meta">${formatRelative(a.time)}</div>
      </div>
    </div>`).join('');
}

// ── Full page load ────────────────────────────────────────────────────────────

/**
 * Fetches all files for the company and refreshes every dashboard widget.
 * Called on first dashboard visit and when navigating back to dashboard.
 */
export async function loadDashboard() {
  // Use store.files if already populated, otherwise fetch
  if (!store.files.length) {
    storeSet({ loading: true });

    const files = await toast.try(
      () => searchFiles(),        // GET /api/files/search?companyId=1
      'Could not load files'
    );

    storeSet({ loading: false });

    if (files) {
      storeSet({ files });
    }
  }

  // Load folder tree for folder count stat
  if (!store.folders.length) {
    const folders = await toast.try(
      () => getFolders(),         // GET /api/folders?companyId=1
      'Could not load folders'
    );
    if (folders) storeSet({ folders });
  }

  _updateStatCards();
  _renderRecentFilesTable();
  _renderActivityList();
}

// ── Init ──────────────────────────────────────────────────────────────────────

/**
 * Wire up dashboard reactivity and the "View All" button.
 * Call once from main.js after DOMContentLoaded.
 */
export function initDashboard() {
  // Re-render widgets whenever files or folders change in the store
  subscribe('files',   () => {
    _updateStatCards();
    _renderRecentFilesTable();
  });
  subscribe('folders', () => _updateStatCards());

  // "View All" recent files button
  document.querySelector('#page-dashboard .btn-outline-primary')
    ?.addEventListener('click', () => showPage('files'));

  // Load data when dashboard page becomes active
  subscribe('currentPage', (page) => {
    if (page === 'dashboard') loadDashboard();
  });
}

function _esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}