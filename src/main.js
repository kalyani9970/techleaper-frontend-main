/**
 * src/main.js
 * Single Page Application Bootloader — file manager edition.
 *
 * Boot order:
 *   1. Inject file-manager shell HTML into #app  ← FIX: was missing entirely
 *   2. Bootstrap CSS/JS
 *   3. Toast container
 *   4. Sidebar + breadcrumb (persistent across page switches)
 *   5. File manager pages:  dashboard, files, upload, trash, shared
 *   6. Modals:              fileGrid, folderGrid, contextMenu, createFolder,
 *                           rename, move, share, preview
 *   7. Page-switch listener (store.currentPage)
 *   8. Initial page render
 */
// main.js
import 'bootstrap-icons/font/bootstrap-icons.min.css';
// src/main.js
import 'bootstrap/dist/css/bootstrap.min.css';

// 1. Alias the import as 'BootstrapLib' to avoid crashing with your function name
import * as BootstrapLib from 'bootstrap';

// 2. Map it to the global window using the exact lowercase name your toast utility expects
window.bootstrap = BootstrapLib;

// 3. Remove or keep the bundled JS script tag as needed
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// ── State & store ─────────────────────────────────────────────────────────────
import { store, subscribe } from './file-management/state/store.js';

// ── Toast ─────────────────────────────────────────────────────────────────────
import { toast } from './file-management/utils/toast.js';

// ── Persistent sidebar & breadcrumb ──────────────────────────────────────────
import { initSidebar, showPage }  from './file-management/components/sidebar.js';
import { initBreadcrumb }         from './file-management/components/breadcrumb.js';

// ── Component layer ───────────────────────────────────────────────────────────
import { initFileGrid, setRenameHandler, setMoveHandler, setShareHandler } from './file-management/components/fileGrid.js';
import { initFolderGrid }         from './file-management/components/folderGrid.js';
import { initContextMenu }        from './file-management/components/contextMenu.js';

// ── Modals ────────────────────────────────────────────────────────────────────
import { initCreateFolderModal }  from './file-management/components/modals/createFolder.js';
import { initRenameModal, showRenameModal } from './file-management/components/modals/renameModal.js';
import { initMoveModal,   showMoveModal   } from './file-management/components/modals/moveModal.js';
import { initShareModal,  showShareModal  } from './file-management/components/modals/shareModal.js';
import { initPreviewModal }       from './file-management/components/modals/previewModal.js';

// ── Pages ─────────────────────────────────────────────────────────────────────
import { initDashboard, loadDashboard } from './file-management/pages/dashboard.js';
import { initFiles }                    from './file-management/pages/files.js';
// FIX: upload.js exports initUploadPage, not initUpload — the mismatch caused a
// "initUpload is not a function" runtime error that crashed the entire bootstrap().
import { initUploadPage }               from './file-management/pages/upload.js';
import { initTrash,  loadTrash  }       from './file-management/pages/trash.js';
import { initShared, loadShared }       from './file-management/pages/shared.js';

// ── File-manager shell HTML ───────────────────────────────────────────────────
// FIX: index.html only contains <div id="app"></div>. main.js called initSidebar(),
// initFileGrid(), etc. but every getElementById() returned null because none of the
// required elements (#page-dashboard, #folderTree, #fileGrid, #toast, …) existed in
// the DOM. The page was permanently blank. The shell must be injected into #app
// before any init functions run.
const FILE_MANAGER_SHELL = `
<div class="fm-layout">

  <!-- SIDEBAR -->
  <aside class="fm-sidebar">
    <div class="fm-logo">
      <div class="fm-logo-mark"><i class="bi bi-hdd-network-fill"></i></div>
      <span class="fm-logo-text">FileVault</span>
    </div>

    <div class="fm-nav-section">
      <div class="fm-nav-label">Main</div>
      <a class="fm-nav-item active" href="#">
        <i class="bi bi-grid-1x2"></i> Dashboard
      </a>
      <a class="fm-nav-item" href="#">
        <i class="bi bi-folder2-open"></i> My Files
      </a>
      <a class="fm-nav-item" href="#">
        <i class="bi bi-clock-history"></i> Recent
      </a>
      <a class="fm-nav-item" href="#">
        <i class="bi bi-share"></i> Shared with Me
      </a>
      <a class="fm-nav-item" href="#">
        <i class="bi bi-star"></i> Starred
      </a>
    </div>

    <div class="fm-nav-section">
      <div class="fm-nav-label">Folders</div>
      <div class="folder-tree" id="folderTree"></div>
    </div>

    <div class="fm-nav-section">
      <div class="fm-nav-label">Manage</div>
      <a class="fm-nav-item" href="#">
        <i class="bi bi-cloud-upload"></i> Upload Files
      </a>
      <a class="fm-nav-item" href="#">
        <i class="bi bi-trash3"></i> Recycle Bin
      </a>
    </div>

    <div class="fm-storage">
      <div class="fm-storage-label">
        <span>Storage</span><span id="storageUsed" style="color:#8f96a8">— / —</span>
      </div>
      <div class="fm-storage-bar"><div class="fm-storage-fill" id="storageFill"></div></div>
    </div>
  </aside>

  <!-- MAIN -->
  <div class="fm-main">

    <!-- TOPBAR -->
    <div class="fm-topbar">
      <div class="fm-search input-group">
        <span class="input-group-text"><i class="bi bi-search" style="font-size:14px"></i></span>
        <input type="text" class="form-control" placeholder="Search files, folders…" id="searchInput">
      </div>
      <div class="fm-topbar-actions">
        <div class="fm-btn-icon position-relative" title="Notifications">
          <i class="bi bi-bell" style="font-size:17px"></i>
        </div>
        <div class="fm-btn-icon" title="Toggle Dark Mode" id="themeToggleBtn">
          <i class="bi bi-moon-stars" style="font-size:16px" id="themeIcon"></i>
        </div>
        <div class="fm-btn-icon" title="Settings">
          <i class="bi bi-gear" style="font-size:16px"></i>
        </div>
        <div class="fm-avatar" title="User">JD</div>
      </div>
    </div>

    <!-- CONTENT AREA -->
    <div class="fm-content">

      <!-- DASHBOARD PAGE -->
      <div class="fm-page active" id="page-dashboard">
        <div class="fm-breadcrumb"><span class="current">Dashboard</span></div>
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon ft-doc"><i class="bi bi-file-earmark-text"></i></div>
              <div>
                <div class="stat-label">Total Files</div>
                <div class="stat-value" id="dashTotalFiles">—</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon ft-folder"><i class="bi bi-folder"></i></div>
              <div>
                <div class="stat-label">Folders</div>
                <div class="stat-value" id="dashTotalFolders">—</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon ft-vid"><i class="bi bi-people"></i></div>
              <div>
                <div class="stat-label">Shared Files</div>
                <div class="stat-value" id="dashSharedFiles">—</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon" style="background:#d1fae5">
                <i class="bi bi-hdd" style="color:#065f46;font-size:20px"></i>
              </div>
              <div>
                <div class="stat-label">Storage Used</div>
                <div class="stat-value" id="dashStorageUsed">—</div>
              </div>
            </div>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-md-8">
            <div class="stat-card">
              <div class="fm-section-header">
                <div class="fm-section-title">Recent Files</div>
                <button class="btn btn-sm btn-outline-primary">View All</button>
              </div>
              <table class="file-list-table w-100">
                <thead><tr>
                  <th>Name</th><th>Modified</th><th>Size</th><th>Type</th>
                </tr></thead>
                <tbody id="recentFilesTable"></tbody>
              </table>
            </div>
          </div>
          <div class="col-md-4">
            <div class="stat-card">
              <div class="fm-section-title mb-3">Storage Breakdown</div>
              <div class="d-flex align-items-center gap-3 mb-3">
                <div class="storage-chart">
                  <svg width="120" height="120" viewBox="0 0 120 120" id="dashDonut">
                    <circle cx="60" cy="60" r="46" fill="none" stroke="#e5e7ef" stroke-width="14"/>
                    <circle cx="60" cy="60" r="46" fill="none" stroke="#2563eb" stroke-width="14"
                            stroke-dasharray="0 289" stroke-linecap="round" id="dashDonutArc"/>
                  </svg>
                  <div class="storage-center">
                    <div style="font-size:17px;font-weight:700;font-family:var(--fm-mono)" id="dashDonutPct">0%</div>
                    <div style="font-size:10px;color:var(--fm-text-muted)">used</div>
                  </div>
                </div>
              </div>
              <div class="fm-section-title mb-2" style="font-size:13px;">Recent Activity</div>
              <div id="activityList"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- FILES PAGE -->
      <div class="fm-page" id="page-files">
        <div class="fm-breadcrumb" id="breadcrumb">
          <span onclick="window._filesGoRoot?.()">Home</span>
          <span class="sep">/</span>
          <span class="current">My Files</span>
        </div>

        <div class="fm-selection-toolbar" id="selectionToolbar">
          <i class="bi bi-check-circle-fill"></i>
          <span class="count" id="selCount">0 selected</span>
          <span class="sep">|</span>
          <button class="fm-sel-btn"><i class="bi bi-arrows-move"></i> Move</button>
          <button class="fm-sel-btn"><i class="bi bi-copy"></i> Copy</button>
          <button class="fm-sel-btn"><i class="bi bi-share"></i> Share</button>
          <button class="fm-sel-btn" style="background:rgba(239,68,68,.25)"><i class="bi bi-trash3"></i> Delete</button>
          <button class="fm-sel-btn ms-auto" onclick="window.clearSelection?.()"><i class="bi bi-x"></i> Clear</button>
        </div>

        <!-- Loading spinner -->
        <div id="filesLoadingSpinner" style="display:none;justify-content:center;padding:32px">
          <span class="spinner-border text-primary"></span>
        </div>

        <div class="fm-section-header">
          <div class="fm-section-title">Folders</div>
          <div class="d-flex gap-2 align-items-center">
            <button class="btn btn-sm btn-primary" id="btnNewFolder">
              <i class="bi bi-folder-plus me-1"></i>New Folder
            </button>
            <button class="btn btn-sm btn-outline-secondary" onclick="window._showUploadPage?.()">
              <i class="bi bi-upload me-1"></i>Upload
            </button>
          </div>
        </div>

        <div class="folder-grid" id="folderGrid"></div>

        <div class="fm-section-header mt-2">
          <div class="fm-section-title">Files</div>
          <div class="d-flex gap-2 align-items-center">
            <div class="fm-view-toggle">
              <div class="fm-view-btn active" id="gridViewBtn" title="Grid View">
                <i class="bi bi-grid-3x3-gap" style="font-size:14px"></i>
              </div>
              <div class="fm-view-btn" id="listViewBtn" title="List View">
                <i class="bi bi-list-ul" style="font-size:14px"></i>
              </div>
            </div>
          </div>
        </div>

        <div id="fileGrid" class="file-grid"></div>
        <div id="fileList" style="display:none">
          <table class="file-list-table w-100">
            <thead><tr>
              <th style="width:20px"><input type="checkbox" id="checkAll"></th>
              <th>Name</th><th>Modified</th><th>Size</th><th>Type</th><th>Actions</th>
            </tr></thead>
            <tbody id="fileListBody"></tbody>
          </table>
        </div>
      </div>

      <!-- UPLOAD PAGE -->
      <div class="fm-page" id="page-upload">
        <div class="fm-breadcrumb"><span class="current">Upload Files</span></div>

        <div class="fm-tabs">
          <div class="fm-tab active"><i class="bi bi-file-earmark-arrow-up"></i> Single</div>
          <div class="fm-tab"><i class="bi bi-files"></i> Multiple</div>
          <div class="fm-tab"><i class="bi bi-puzzle"></i> Chunk Upload</div>
        </div>

        <div id="uploadTabSingle">
          <div class="upload-zone" id="uploadZone">
            <i class="bi bi-cloud-upload-fill"></i>
            <div style="font-size:16px;font-weight:600;margin-bottom:6px">Drop files here or click to browse</div>
            <div style="font-size:13px;color:var(--fm-text-muted)">Supports all file types — max 100MB per file</div>
            <input type="file" id="fileInput" style="display:none" multiple>
          </div>
          <div id="uploadList" class="mt-3"></div>
          <div class="row g-3 mt-1">
            <div class="col-md-4">
              <label class="form-label fw-medium" style="font-size:13px">Destination Folder</label>
              <select class="form-select form-select-sm" id="uploadFolderSelect">
                <option value="">/ (Root)</option>
              </select>
            </div>
            <div class="col-md-4 d-flex align-items-end">
              <button class="btn btn-primary btn-sm w-100" onclick="window.startUpload?.()">
                <i class="bi bi-cloud-upload me-1"></i>Upload Files
              </button>
            </div>
          </div>
        </div>

        <div id="uploadTabChunk" style="display:none">
          <div class="stat-card">
            <div class="mb-3">
              <label class="form-label fw-medium" style="font-size:13px">Select Large File</label>
              <input type="file" class="form-control form-control-sm" id="chunkFileInput">
            </div>
            <div id="chunkInfo" style="display:none">
              <div class="d-flex justify-content-between mb-2">
                <span id="chunkFileName" style="font-size:13px;font-weight:500"></span>
                <span id="chunkFileSize" style="font-size:12px;color:var(--fm-text-muted)"></span>
              </div>
              <div class="d-flex gap-3 mb-3" style="font-size:12px;color:var(--fm-text-muted)">
                <span id="chunkProgress">Chunk: 0 / 0</span>
                <span id="chunkPercent">0%</span>
                <span class="fm-badge fm-badge-amber" id="chunkStatus">Pending</span>
              </div>
              <div class="chunk-progress mb-3"><div class="chunk-fill" id="chunkFill"></div></div>
              <div class="d-flex gap-2">
                <button class="btn btn-primary btn-sm" onclick="window.startChunkUpload?.()">
                  <i class="bi bi-play-fill me-1"></i>Start Upload
                </button>
                <button class="btn btn-outline-secondary btn-sm" onclick="window.pauseChunkUpload?.()">
                  <i class="bi bi-pause-fill me-1"></i>Pause
                </button>
                <button class="btn btn-outline-danger btn-sm" onclick="window.cancelChunkUpload?.()">
                  <i class="bi bi-x-circle me-1"></i>Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- RECENT PAGE -->
      <div class="fm-page" id="page-recent">
        <div class="fm-breadcrumb"><span class="current">Recent Activity</span></div>
        <div class="stat-card">
          <div class="fm-section-title mb-3">File Activity Log</div>
          <div id="fullActivityList"></div>
        </div>
      </div>

      <!-- SHARED PAGE -->
      <div class="fm-page" id="page-shared">
        <div class="fm-breadcrumb"><span class="current">Shared with Me</span></div>

        <div id="sharedEmpty" class="d-none text-center py-5" style="color:var(--fm-text-muted)">
          <i class="bi bi-share" style="font-size:2.5rem;display:block;margin-bottom:8px"></i>
          No shared files yet.
          <br><button class="btn btn-sm btn-outline-primary mt-3" id="sharedGoFilesBtn">Go to My Files</button>
        </div>

        <div id="sharedContent">
          <div class="stat-card">
            <div class="fm-section-header">
              <div class="fm-section-title">Shared Files
                <span class="fm-badge fm-badge-gray ms-2" id="sharedItemCount"></span>
              </div>
              <div class="fm-search input-group" style="max-width:260px">
                <span class="input-group-text"><i class="bi bi-search" style="font-size:12px"></i></span>
                <input type="text" class="form-control form-control-sm" placeholder="Search shared…" id="sharedSearchInput">
              </div>
            </div>
            <table class="file-list-table w-100">
              <thead><tr>
                <th>Name</th><th>Type</th><th>Size</th><th>Share Type</th><th>Shared</th><th>Actions</th>
              </tr></thead>
              <tbody id="sharedFileList"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- STARRED PAGE -->
      <div class="fm-page" id="page-starred">
        <div class="fm-breadcrumb"><span class="current">Starred Files</span></div>
        <div class="file-grid" id="starredGrid"></div>
      </div>

      <!-- TRASH PAGE -->
      <div class="fm-page" id="page-trash">
        <div class="fm-breadcrumb"><span class="current">Recycle Bin</span></div>

        <div id="trashEmpty" class="d-none text-center py-5" style="color:var(--fm-text-muted)">
          <i class="bi bi-trash3" style="font-size:2.5rem;display:block;margin-bottom:8px"></i>
          Recycle Bin is empty.
        </div>

        <div id="trashContent">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div style="font-size:13px;color:var(--fm-text-muted)">
              Files are permanently deleted after 30 days.
              <span class="fm-badge fm-badge-gray ms-2" id="trashItemCount"></span>
            </div>
            <button class="btn btn-sm btn-outline-danger" id="trashClearAllBtn">
              <i class="bi bi-trash3 me-1"></i>Clear All
            </button>
          </div>
          <table class="file-list-table w-100">
            <thead><tr>
              <th>Name</th><th>Type</th><th>Size</th><th>Created</th><th>Deleted</th><th>Actions</th>
            </tr></thead>
            <tbody id="trashFileList"></tbody>
          </table>
        </div>
      </div>

    </div><!-- /fm-content -->
  </div><!-- /fm-main -->
</div><!-- /fm-layout -->

<!-- Context Menu -->
<div class="fm-ctx-menu" id="contextMenu">
  <div class="fm-ctx-item" onclick="window._ctxAction?.('open')"><i class="bi bi-box-arrow-up-right"></i> Open</div>
  <div class="fm-ctx-item" onclick="window._ctxAction?.('preview')"><i class="bi bi-eye"></i> Preview</div>
  <div class="fm-ctx-item" onclick="window._ctxAction?.('download')"><i class="bi bi-download"></i> Download</div>
  <div class="fm-ctx-divider"></div>
  <div class="fm-ctx-item" onclick="window._ctxAction?.('share')"><i class="bi bi-share"></i> Share</div>
  <div class="fm-ctx-divider"></div>
  <div class="fm-ctx-item" onclick="window._ctxAction?.('rename')"><i class="bi bi-pencil"></i> Rename</div>
  <div class="fm-ctx-item" onclick="window._ctxAction?.('move')"><i class="bi bi-arrows-move"></i> Move to</div>
  <div class="fm-ctx-item" onclick="window._ctxAction?.('copy')"><i class="bi bi-copy"></i> Copy</div>
  <div class="fm-ctx-item" onclick="window._ctxAction?.('version')"><i class="bi bi-clock-history"></i> Version History</div>
  <div class="fm-ctx-divider"></div>
  <div class="fm-ctx-item danger" onclick="window._ctxAction?.('delete')"><i class="bi bi-trash3"></i> Delete</div>
</div>

<!-- Move modal placeholder (initMoveModal injects content) -->
<div class="modal fade" id="moveModal" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" style="font-size:15px;font-weight:600">
          <i class="bi bi-arrows-move me-2"></i>Move to Folder
        </h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
      </div>
      <div class="modal-body">
        <div style="font-size:13px;color:var(--fm-text-muted);margin-bottom:10px">Select destination folder:</div>
        <div id="moveFolderTree" style="max-height:280px;overflow-y:auto;"></div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-sm btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
        <button class="btn btn-sm btn-primary"><i class="bi bi-arrows-move me-1"></i>Move Here</button>
      </div>
    </div>
  </div>
</div>

<!-- Rename modal placeholder (initRenameModal injects content) -->
<div class="modal fade" id="renameModal" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered modal-sm">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" style="font-size:15px;font-weight:600">
          <i class="bi bi-pencil me-2"></i>Rename
        </h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
      </div>
      <div class="modal-body">
        <input type="text" class="form-control" id="renameInput" placeholder="New name…">
      </div>
      <div class="modal-footer">
        <button class="btn btn-sm btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
        <button class="btn btn-sm btn-primary" id="renameConfirmBtn">Rename</button>
      </div>
    </div>
  </div>
</div>

<!-- Create Folder modal — required by components/modals/createFolder.js -->
<div class="modal fade" id="createFolderModal" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered modal-sm">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" style="font-size:15px;font-weight:600">
          <i class="bi bi-folder-plus me-2"></i>New Folder
        </h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
      </div>
      <div class="modal-body">
        <div class="mb-3">
          <label class="form-label fw-medium" style="font-size:13px">Folder name</label>
          <input type="text" class="form-control" id="newFolderName" placeholder="e.g. Projects">
          <div class="invalid-feedback">Folder name cannot be empty.</div>
        </div>
        <div>
          <label class="form-label fw-medium" style="font-size:13px">Parent folder</label>
          <select class="form-select form-select-sm" id="parentFolderSelect">
            <option value="">/ (Root)</option>
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-sm btn-outline-secondary" data-bs-dismiss="modal">Cancel</button>
        <button class="btn btn-sm btn-primary" id="createFolderBtn">
          <i class="bi bi-folder-plus me-1"></i>Create
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Toast -->
<div class="position-fixed bottom-0 end-0 p-3" style="z-index:11000">
  <div id="toast" class="toast align-items-center border-0" role="alert" aria-live="assertive" aria-atomic="true">
    <div class="d-flex">
      <div class="toast-body" id="toastMessage" style="font-size:13px;"></div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>
  </div>
</div>
`;

// ── Page-switch side effects ──────────────────────────────────────────────────

function onPageChange(newPage) {
  switch (newPage) {
    case 'dashboard':
      loadDashboard();
      break;
    case 'trash':
      loadTrash();
      break;
    case 'shared':
      loadShared();
      break;
  }
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────

async function bootstrap() {
  // FIX: Inject the file-manager shell HTML into #app FIRST.
  // Without this, every getElementById call in every init function returns null,
  // all event bindings silently fail, and the page stays completely blank.
  const appEl = document.getElementById('app');
  if (appEl) {
    appEl.innerHTML = FILE_MANAGER_SHELL;
  }

  // Wire upload-zone click (the zone itself needs the hidden input)
  const uploadZone = document.getElementById('uploadZone');
  const fileInput  = document.getElementById('fileInput');
  if (uploadZone && fileInput) {
    uploadZone.addEventListener('click', () => fileInput.click());
    uploadZone.addEventListener('dragover',  (e) => { e.preventDefault(); uploadZone.classList.add('dragover'); });
    uploadZone.addEventListener('dragleave', ()  => uploadZone.classList.remove('dragover'));
    uploadZone.addEventListener('drop',      (e) => { e.preventDefault(); uploadZone.classList.remove('dragover'); window.handleDrop?.(e); });
  }

  // Theme toggle
  document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
    const html = document.documentElement;
    const dark = html.getAttribute('data-bs-theme') === 'dark';
    html.setAttribute('data-bs-theme', dark ? 'light' : 'dark');
    const icon = document.getElementById('themeIcon');
    if (icon) icon.className = dark ? 'bi bi-moon-stars' : 'bi bi-sun';
  });

  // 2. Sidebar navigation + folder tree
  try {
    await initSidebar();
  } catch (err) {
    console.error('[boot] Sidebar init error', err);
  }

  // 3. Breadcrumb
  try {
    initBreadcrumb();
  } catch (err) {
    console.error('[boot] Breadcrumb init error', err);
  }

  // 4. Component layer
  try {
    initFolderGrid();
    initFileGrid();
    initContextMenu();
  } catch (err) {
    console.error('[boot] Grid/ContextMenu init error', err);
  }

  // 5. Modals
  try {
    initCreateFolderModal();
    initRenameModal();
    initMoveModal();
    initShareModal();
    initPreviewModal();

    setRenameHandler(showRenameModal);
    setMoveHandler(showMoveModal);
    setShareHandler(showShareModal);

    window._openCreateFolderModal = () => window.showCreateFolderModal?.();
  } catch (err) {
    console.error('[boot] Modal init error', err);
  }

  // 6. Pages
  try {
    initDashboard();
    initFiles();
    // FIX: was imported as initUpload but the export name is initUploadPage
    initUploadPage();
    initTrash();
    initShared();
  } catch (err) {
    console.error('[boot] Page init error', err);
  }

  // 7. Page-switch subscription
  subscribe('currentPage', (newPage) => {
    try { onPageChange(newPage); }
    catch (err) { console.error('[boot] Page change handler error', err); }
  });

  // 8. Show initial page
  const initialPage = store.currentPage ?? 'dashboard';
  showPage(initialPage);

  console.info('[boot] File Manager SPA ready.');
}

window.addEventListener('DOMContentLoaded', bootstrap);
export default bootstrap;