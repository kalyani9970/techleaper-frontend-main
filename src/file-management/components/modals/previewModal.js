/**
 * components/modals/previewModal.js
 * Drives #previewModal from the template.
 * Fetches the file from GET /api/files/{id}/preview and renders it inline.
 *
 * Supported preview types (matched by MIME / extension):
 *   - Images (jpg, png, gif, svg, webp)   → <img>
 *   - PDF                                  → <iframe>
 *   - Video (mp4, webm, mov)              → <video>
 *   - Audio (mp3, wav, ogg, m4a)          → <audio>
 *   - Text / Code / JSON / Markdown       → <pre>
 *   - Office docs (docx, xlsx, pptx)      → Google Docs Viewer iframe
 *   - Other                               → download prompt
 *
 * Uses setPreviewHandler in fileGrid.js to register itself as the preview opener.
 */

import { getFilePreview, downloadFile, triggerDownload } from '../../api/files.api.js';
import { setPreviewHandler } from '../fileGrid.js';
import { formatSize, formatDate } from '../../utils/formatters.js';
import { toast } from '../../utils/toast.js';
import { COMPANY_ID, API_BASE_URL } from '../../config.js';

const MODAL_ID = 'previewModal';

let _bsModal    = null;
let _targetFile = null;
let _objectUrl  = null; // current blob URL — revoked on close

function getModal() {
  if (_bsModal) return _bsModal;
  const el = document.getElementById(MODAL_ID);
  if (!el) return null;
  _bsModal = bootstrap.Modal.getOrCreateInstance(el, { backdrop: true });
  return _bsModal;
}

// ── Build modal HTML (injected on init if placeholder is empty) ───────────────

function _buildModalHTML() {
  return `
    <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content" style="min-height:520px">
        <div class="modal-header border-0 pb-0">
          <div>
            <h5 class="modal-title fw-semibold mb-0" id="previewFileName">Preview</h5>
            <small class="text-muted" id="previewFileMeta"></small>
          </div>
          <div class="d-flex gap-2 ms-auto">
            <button class="btn btn-sm btn-outline-secondary" id="previewDownloadBtn"
                    onclick="window._previewDownload()" title="Download">
              <i class="bi bi-download me-1"></i>Download
            </button>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
        </div>

        <div class="modal-body p-3 d-flex flex-column align-items-center justify-content-center"
             id="previewBody" style="min-height:420px">
          <!-- Content injected by renderPreview() -->
          <div class="text-center text-muted py-5" id="previewLoadingState">
            <span class="spinner-border spinner-border-sm me-2"></span>Loading preview…
          </div>
        </div>
      </div>
    </div>`;
}

// ── MIME helpers ──────────────────────────────────────────────────────────────

const IMAGE_MIMES  = ['image/jpeg','image/png','image/gif','image/svg+xml','image/webp','image/bmp'];
const VIDEO_MIMES  = ['video/mp4','video/webm','video/quicktime','video/x-msvideo'];
const AUDIO_MIMES  = ['audio/mpeg','audio/wav','audio/ogg','audio/mp4','audio/flac','audio/x-m4a'];
const TEXT_MIMES   = ['text/plain','text/html','text/css','text/javascript',
                      'application/json','application/xml','text/csv','text/markdown'];
const OFFICE_MIMES = [
  'application/vnd.openxmlformats-officedocument',
  'application/vnd.ms-',
  'application/msword',
];

function _isImage(mime)  { return IMAGE_MIMES.includes(mime); }
function _isVideo(mime)  { return VIDEO_MIMES.includes(mime); }
function _isAudio(mime)  { return AUDIO_MIMES.includes(mime); }
function _isPDF(mime)    { return mime === 'application/pdf'; }
function _isText(mime)   { return TEXT_MIMES.some(m => mime.startsWith(m)); }
function _isOffice(mime) { return OFFICE_MIMES.some(p => mime.includes(p)); }

// ── Render content ────────────────────────────────────────────────────────────

function _setBody(html) {
  const body = document.getElementById('previewBody');
  if (body) body.innerHTML = html;
}

function _renderImage(url, name) {
  _setBody(`
    <img src="${url}" alt="${_esc(name)}"
         style="max-width:100%;max-height:70vh;border-radius:8px;object-fit:contain">`);
}

function _renderPDF(url) {
  _setBody(`
    <iframe src="${url}" style="width:100%;height:70vh;border:none;border-radius:6px"></iframe>`);
}

function _renderVideo(url, mime) {
  _setBody(`
    <video controls style="max-width:100%;max-height:70vh;border-radius:8px">
      <source src="${url}" type="${mime}">
      Your browser does not support video playback.
    </video>`);
}

function _renderAudio(url, mime) {
  _setBody(`
    <div class="d-flex flex-column align-items-center gap-3 py-4">
      <i class="bi bi-music-note-beamed" style="font-size:4rem;color:var(--fm-text-muted)"></i>
      <audio controls style="width:100%;max-width:420px">
        <source src="${url}" type="${mime}">
        Your browser does not support audio playback.
      </audio>
    </div>`);
}

async function _renderText(response, name) {
  try {
    const text = await response.text();
    const escaped = text
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    _setBody(`
      <pre style="width:100%;max-height:65vh;overflow:auto;font-size:12px;
                  background:#f8f9fa;border-radius:8px;padding:16px;text-align:left;">${escaped}</pre>`);
  } catch {
    _renderUnsupported(name);
  }
}

function _renderOffice(fileId, name) {
  // Build the preview URL to pass through Google Docs viewer
  const rawUrl = encodeURIComponent(
    `${API_BASE_URL}/api/files/${fileId}/preview?companyId=${COMPANY_ID}`
  );
  _setBody(`
    <div class="text-center py-2 w-100">
      <p class="text-muted mb-2" style="font-size:12px">Previewing via Google Docs Viewer</p>
      <iframe src="https://docs.google.com/gview?url=${rawUrl}&embedded=true"
              style="width:100%;height:70vh;border:none;border-radius:6px"></iframe>
    </div>`);
}

function _renderUnsupported(name) {
  _setBody(`
    <div class="text-center py-5">
      <i class="bi bi-file-earmark-x" style="font-size:4rem;color:var(--fm-text-muted)"></i>
      <p class="mt-3 fw-medium">${_esc(name)}</p>
      <p class="text-muted" style="font-size:13px">This file type cannot be previewed in the browser.</p>
      <button class="btn btn-primary btn-sm" onclick="window._previewDownload()">
        <i class="bi bi-download me-1"></i>Download instead
      </button>
    </div>`);
}

function _esc(str = '') {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── Main preview loader ───────────────────────────────────────────────────────

async function renderPreview(file) {
  const id   = file.id   ?? file.Id;
  const name = file.file_Name ?? file.File_Name ?? '';
  const ext  = (file.extension ?? file.Extension ?? '').replace(/^\./, '').toLowerCase();
  const size = file.file_Size ?? file.File_Size ?? 0;
  const date = file.created_Date ?? file.Created_Date ?? '';

  // Update header
  const nameEl = document.getElementById('previewFileName');
  const metaEl = document.getElementById('previewFileMeta');
  if (nameEl) nameEl.textContent = name;
  if (metaEl) metaEl.textContent = `${ext.toUpperCase()} · ${formatSize(size)} · ${formatDate(date)}`;

  // Loading state
  _setBody(`<div class="text-center text-muted py-5">
    <span class="spinner-border spinner-border-sm me-2"></span>Loading preview…
  </div>`);

  // Fetch raw response from preview endpoint
  const response = await toast.try(
    () => getFilePreview(id),
    'Preview failed'
  );

  if (!response) {
    _renderUnsupported(name);
    return;
  }

  // Revoke previous blob URL
  if (_objectUrl) { URL.revokeObjectURL(_objectUrl); _objectUrl = null; }

  const mime = (response.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();

  if (_isImage(mime)) {
    const blob = await response.blob();
    _objectUrl = URL.createObjectURL(blob);
    _renderImage(_objectUrl, name);

  } else if (_isPDF(mime)) {
    const blob = await response.blob();
    _objectUrl = URL.createObjectURL(blob);
    _renderPDF(_objectUrl);

  } else if (_isVideo(mime)) {
    const blob = await response.blob();
    _objectUrl = URL.createObjectURL(blob);
    _renderVideo(_objectUrl, mime);

  } else if (_isAudio(mime)) {
    const blob = await response.blob();
    _objectUrl = URL.createObjectURL(blob);
    _renderAudio(_objectUrl, mime);

  } else if (_isText(mime)) {
    await _renderText(response, name);

  } else if (_isOffice(mime)) {
    _renderOffice(id, name);

  } else {
    // Try text as last resort for unknown types
    const clonedResp = response.clone?.() ?? response;
    await _renderText(clonedResp, name).catch(() => _renderUnsupported(name));
  }
}

// ── Download from within preview ─────────────────────────────────────────────

window._previewDownload = async function() {
  if (!_targetFile) return;
  const id   = _targetFile.id ?? _targetFile.Id;
  const name = _targetFile.file_Name ?? _targetFile.File_Name ?? 'download';
  const result = await toast.try(async () => {
    const resp = await downloadFile(id);
    await triggerDownload(resp, name);
  }, 'Download failed');
  if (result !== null) toast.success('Download started.');
};

// ── Open ──────────────────────────────────────────────────────────────────────

export function showPreviewModal(file) {
  _targetFile = file;
  getModal()?.show();
  // Render after modal is visible (next tick avoids layout flash)
  requestAnimationFrame(() => renderPreview(file));
}

// ── Init ──────────────────────────────────────────────────────────────────────

export function initPreviewModal() {
  // Inject HTML if placeholder is empty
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

  // Revoke blob URL and stop media on close
  modalEl.addEventListener('hidden.bs.modal', () => {
    if (_objectUrl) { URL.revokeObjectURL(_objectUrl); _objectUrl = null; }
    // Stop any playing video/audio
    modalEl.querySelectorAll('video,audio').forEach(el => { el.pause(); el.src = ''; });
    _targetFile = null;
  });

  // Register as the fileGrid's preview handler
  setPreviewHandler(showPreviewModal);
}