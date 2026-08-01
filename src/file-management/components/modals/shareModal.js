/**
 * components/modals/shareModal.js
 * Drives #shareModal from the template.
 *
 * Two modes in one modal:
 *   1. Share with user  → POST /api/files/{id}/share
 *      Fields: User_Id, Can_View, Can_Download, Can_Edit, Can_Delete
 *   2. Generate public link → POST /api/files/{id}/share-link
 *      Fields: Expires_In_Hours (optional), Password (optional)
 *
 * On success, calls window._onFileShared so shared.js can cache the entry.
 */

import { shareFileWithUser, generateShareLink } from '../../api/files.api.js';
import { toast } from '../../utils/toast.js';

const MODAL_ID = 'shareModal';

let _bsModal    = null;
let _targetFile = null;

function getModal() {
  if (_bsModal) return _bsModal;
  const el = document.getElementById(MODAL_ID);
  if (!el) return null;
  _bsModal = bootstrap.Modal.getOrCreateInstance(el);
  return _bsModal;
}

// ── Build modal HTML (injected once on init) ──────────────────────────────────

function _buildModalHTML() {
  return `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header border-0 pb-0">
          <h5 class="modal-title fw-semibold">
            <i class="bi bi-share me-2 text-primary"></i>Share File
          </h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body pt-2">
          <!-- File name badge -->
          <div class="mb-3 p-2 rounded-2" style="background:#f8f9fa">
            <span id="shareFileName" class="fw-medium text-truncate d-block"
                  style="font-size:13px;max-width:100%">—</span>
          </div>

          <!-- Mode tabs -->
          <ul class="nav nav-tabs nav-fill mb-3" id="shareModeTabs">
            <li class="nav-item">
              <button class="nav-link active" id="shareTabUser"
                      onclick="window._shareSetMode('user')">
                <i class="bi bi-person me-1"></i>Share with User
              </button>
            </li>
            <li class="nav-item">
              <button class="nav-link" id="shareTabLink"
                      onclick="window._shareSetMode('link')">
                <i class="bi bi-link-45deg me-1"></i>Public Link
              </button>
            </li>
          </ul>

          <!-- ─── User share panel ────────────────────────────────────── -->
          <div id="sharePanelUser">
            <div class="mb-3">
              <label class="form-label fw-medium" style="font-size:13px">
                User ID
                <span class="badge bg-warning text-dark ms-1" style="font-size:10px;font-weight:500">
                  Backend DB only
                </span>
              </label>
              <input type="number" class="form-control form-control-sm" id="shareUserId"
                     placeholder="Enter numeric database User ID (e.g. 1, 2, 3)" min="1">
              <div class="form-text text-muted" style="font-size:11px">
                Use the numeric ID from the database — not from the User Management screen.
              </div>
              <div class="invalid-feedback">A valid numeric User ID is required.</div>
            </div>

            <p class="text-muted mb-2" style="font-size:12px">Permissions</p>
            <div class="row g-2 mb-1">
              <div class="col-6">
                <div class="form-check form-switch">
                  <input class="form-check-input" type="checkbox" id="shareCanView" checked>
                  <label class="form-check-label" for="shareCanView" style="font-size:13px">View</label>
                </div>
              </div>
              <div class="col-6">
                <div class="form-check form-switch">
                  <input class="form-check-input" type="checkbox" id="shareCanDownload" checked>
                  <label class="form-check-label" for="shareCanDownload" style="font-size:13px">Download</label>
                </div>
              </div>
              <div class="col-6">
                <div class="form-check form-switch">
                  <input class="form-check-input" type="checkbox" id="shareCanEdit">
                  <label class="form-check-label" for="shareCanEdit" style="font-size:13px">Edit</label>
                </div>
              </div>
              <div class="col-6">
                <div class="form-check form-switch">
                  <input class="form-check-input" type="checkbox" id="shareCanDelete">
                  <label class="form-check-label" for="shareCanDelete" style="font-size:13px">Delete</label>
                </div>
              </div>
            </div>
          </div>

          <!-- ─── Public link panel ──────────────────────────────────── -->
          <div id="sharePanelLink" style="display:none">
            <div class="mb-3">
              <label class="form-label fw-medium" style="font-size:13px">
                Expires in (hours) <span class="text-muted fw-normal">— optional</span>
              </label>
              <input type="number" class="form-control form-control-sm" id="shareLinkExpiry"
                     placeholder="e.g. 24 (leave blank for no expiry)" min="1">
            </div>
            <div class="mb-3">
              <label class="form-label fw-medium" style="font-size:13px">
                Password <span class="text-muted fw-normal">— optional</span>
              </label>
              <input type="password" class="form-control form-control-sm" id="shareLinkPassword"
                     placeholder="Leave blank for open access">
            </div>

            <!-- Generated link display -->
            <div id="shareLinkResult" class="d-none">
              <label class="form-label fw-medium" style="font-size:13px">Generated link</label>
              <div class="input-group input-group-sm">
                <input type="text" class="form-control" id="shareLinkOutput" readonly>
                <button class="btn btn-outline-secondary" onclick="window._shareCopyLink()"
                        title="Copy link">
                  <i class="bi bi-clipboard"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer border-0 pt-0">
          <button type="button" class="btn btn-sm btn-light" data-bs-dismiss="modal">Cancel</button>
          <button type="button" class="btn btn-sm btn-primary" id="shareSubmitBtn"
                  onclick="window._shareSubmit()">
            <i class="bi bi-share me-1"></i>Share
          </button>
        </div>
      </div>
    </div>`;
}

// ── Mode switching ────────────────────────────────────────────────────────────

let _mode = 'user'; // 'user' | 'link'

window._shareSetMode = function(mode) {
  _mode = mode;

  document.getElementById('shareTabUser')?.classList.toggle('active', mode === 'user');
  document.getElementById('shareTabLink')?.classList.toggle('active', mode === 'link');
  document.getElementById('sharePanelUser').style.display = mode === 'user' ? 'block' : 'none';
  document.getElementById('sharePanelLink').style.display = mode === 'link' ? 'block' : 'none';

  // Update button label
  const btn = document.getElementById('shareSubmitBtn');
  if (btn) {
    btn.innerHTML = mode === 'user'
      ? '<i class="bi bi-share me-1"></i>Share'
      : '<i class="bi bi-link-45deg me-1"></i>Generate Link';
  }

  // Reset link result area on tab switch
  document.getElementById('shareLinkResult')?.classList.add('d-none');
};

// ── Copy generated link ───────────────────────────────────────────────────────

window._shareCopyLink = async function() {
  const link = document.getElementById('shareLinkOutput')?.value;
  if (!link) return;
  try {
    await navigator.clipboard.writeText(link);
    toast.success('Link copied to clipboard!');
  } catch {
    toast.info(`Link: ${link}`);
  }
};

// ── Submit handlers ───────────────────────────────────────────────────────────

window._shareSubmit = async function() {
  if (!_targetFile) return;

  if (_mode === 'user') {
    await _handleShareUser();
  } else {
    await _handleGenerateLink();
  }
};

async function _handleShareUser() {
  const userInput = document.getElementById('shareUserId');
  const userId    = parseInt(userInput?.value, 10);

  if (!userId || userId < 1) {
    userInput?.classList.add('is-invalid');
    userInput?.focus();
    return;
  }
  userInput.classList.remove('is-invalid');

  const fileId = _targetFile.id ?? _targetFile.Id;
  const btn    = document.getElementById('shareSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Sharing…'; }

  const ok = await toast.try(
    () => shareFileWithUser(fileId, {
      userId,
      canView:     document.getElementById('shareCanView')?.checked     ?? true,
      canDownload: document.getElementById('shareCanDownload')?.checked ?? true,
      canEdit:     document.getElementById('shareCanEdit')?.checked     ?? false,
      canDelete:   document.getElementById('shareCanDelete')?.checked   ?? false,
    }),
    'Share failed'
  );

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-share me-1"></i>Share';
  }

  if (ok !== null) {
    toast.success(`File shared with User #${userId}.`);
    window._onFileShared?.(_targetFile, { sharedWith: userId });
    getModal()?.hide();
  }
}

async function _handleGenerateLink() {
  const fileId  = _targetFile.id ?? _targetFile.Id;
  const expiry  = parseInt(document.getElementById('shareLinkExpiry')?.value, 10) || null;
  const pwd     = document.getElementById('shareLinkPassword')?.value || null;

  const btn = document.getElementById('shareSubmitBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Generating…'; }

  const link = await toast.try(
    () => generateShareLink(fileId, { expiresInHours: expiry, password: pwd }),
    'Link generation failed'
  );

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-link-45deg me-1"></i>Generate Link';
  }

  if (link) {
    // Show the link inline
    const output = document.getElementById('shareLinkOutput');
    if (output) output.value = link;
    document.getElementById('shareLinkResult')?.classList.remove('d-none');

    window._onFileShared?.(_targetFile, { link });
    toast.success('Public share link generated!');

    // Auto-copy
    try { await navigator.clipboard.writeText(link); } catch { /* silent */ }
  }
}

// ── Open ──────────────────────────────────────────────────────────────────────

export function showShareModal(file) {
  _targetFile = file;
  _mode       = 'user';

  // Pre-fill file name
  const nameEl = document.getElementById('shareFileName');
  if (nameEl) nameEl.textContent = file.file_Name ?? file.File_Name ?? '';

  // Reset form
  const userIdEl = document.getElementById('shareUserId');
  if (userIdEl) { userIdEl.value = ''; userIdEl.classList.remove('is-invalid'); }
  document.getElementById('shareLinkExpiry')  && (document.getElementById('shareLinkExpiry').value  = '');
  document.getElementById('shareLinkPassword') && (document.getElementById('shareLinkPassword').value = '');
  document.getElementById('shareLinkResult')?.classList.add('d-none');

  window._shareSetMode('user');
  getModal()?.show();
}

// ── Init ──────────────────────────────────────────────────────────────────────

export function initShareModal() {
  // Inject modal HTML if the placeholder element exists but is empty
  let modalEl = document.getElementById(MODAL_ID);
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id        = MODAL_ID;
    modalEl.className = 'modal fade';
    modalEl.tabIndex  = -1;
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML = _buildModalHTML();
    document.body.appendChild(modalEl);
  } else if (!modalEl.innerHTML.trim()) {
    modalEl.innerHTML = _buildModalHTML();
  }

  // Clean up on close
  modalEl.addEventListener('hidden.bs.modal', () => {
    _targetFile = null;
  });
}