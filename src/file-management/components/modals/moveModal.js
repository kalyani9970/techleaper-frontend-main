/**
 * components/modals/moveModal.js
 * Drives the existing #moveModal from the template.
 * - Renders the real folder tree into #moveFolderTree from the API
 * - Tracks the selected destination folder
 * - On confirm calls POST /api/files/move
 *
 * Uses the exact .folder-tree-item structure the template defines.
 */

import { getFolderTree } from '../../api/folders.api.js';
import { moveFile } from '../../api/files.api.js';
import { store } from '../../state/store.js';
import { toast } from '../../utils/toast.js';

const MODAL_ID   = 'moveModal';
const TREE_ID    = 'moveFolderTree';
const CONFIRM_ID = 'moveConfirmBtn';

let _bsModal         = null;
let _targetFile      = null;   // file being moved
let _selectedFolder  = null;   // { id, name } of the chosen destination

function getModal() {
  if (_bsModal) return _bsModal;
  const el = document.getElementById(MODAL_ID);
  if (!el) return null;
  _bsModal = bootstrap.Modal.getOrCreateInstance(el);
  return _bsModal;
}

// ── Folder tree for the picker ────────────────────────────────────────────────

async function loadMoveTree() {
  const container = document.getElementById(TREE_ID);
  if (!container) return;

  container.innerHTML = `<div style="font-size:13px;color:var(--fm-text-muted);padding:8px">Loading folders…</div>`;
  _selectedFolder = null;

  const tree = await toast.try(
    () => getFolderTree(),
    'Could not load folders'
  );

  if (!tree) {
    container.innerHTML = `<div style="font-size:13px;color:var(--fm-danger);padding:8px">Failed to load folders.</div>`;
    return;
  }

  // Add a "Root (My Files)" option at the top
  container.innerHTML = _buildMoveTreeHTML(tree, 0, true);
}

function _buildMoveTreeHTML(nodes, level, includeRoot = false) {
  let html = '';

  if (includeRoot) {
    html += `
      <div class="folder-tree-item mb-1" id="mft_root"
           onclick="window._moveSelectTarget(null, 'My Files', 'mft_root')"
           style="padding-left:${8 + level * 14}px">
        <i class="bi bi-house-fill folder-icon"></i>
        <span>/ Root (My Files)</span>
      </div>`;
  }

  html += (nodes ?? []).map(f => {
    const id       = f.id ?? f.Id;
    const name     = f.folder_Name ?? f.Folder_Name ?? '';
    const children = f.children ?? [];
    const elId     = `mft_${id}`;
    const indent   = 8 + level * 14;

    const childHtml = children.length
      ? _buildMoveTreeHTML(children, level + 1, false)
      : '';

    return `
      <div class="folder-tree-item mb-1" id="${elId}"
           onclick="window._moveSelectTarget(${id}, '${_esc(name)}', '${elId}')"
           style="padding-left:${indent}px">
        <i class="bi bi-folder-fill folder-icon"></i>
        <span style="flex:1">${_esc(name)}</span>
      </div>
      ${childHtml}`;
  }).join('');

  return html;
}

function _esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, "\\'");
}

// ── Global handler: select a destination row ─────────────────────────────────

window._moveSelectTarget = function(folderId, folderName, elId) {
  // Highlight selected row
  document.querySelectorAll(`#${TREE_ID} .folder-tree-item`)
    .forEach(el => el.classList.remove('active'));
  document.getElementById(elId)?.classList.add('active');

  _selectedFolder = folderId !== null ? { id: folderId, name: folderName } : null;
};

// ── Open ─────────────────────────────────────────────────────────────────────

/**
 * Open the Move modal for a given file.
 * @param {object} file  FileSearchResultDto
 */
export async function showMoveModal(file) {
  _targetFile     = file;
  _selectedFolder = null;

  getModal()?.show();
  await loadMoveTree();
}

// ── Submit ────────────────────────────────────────────────────────────────────

async function handleMove() {
  if (!_targetFile) return;

  const fileId   = _targetFile.id ?? _targetFile.Id;
  const fileName = _targetFile.file_Name ?? _targetFile.File_Name ?? 'File';
  const destId   = _selectedFolder?.id ?? null;    // null = move to root
  const destName = _selectedFolder?.name ?? 'Root';

  // Prevent moving to the same folder
  if (destId === (store.currentFolderId ?? null) && destId !== null) {
    toast.warning('File is already in this folder.');
    return;
  }

  const btn = document.getElementById(CONFIRM_ID);
  if (btn) { btn.disabled = true; btn.textContent = 'Moving…'; }

  const ok = await toast.try(
    () => moveFile(fileId, destId),
    'Move failed'
  );

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-arrows-move me-1"></i>Move Here';
  }

  if (ok !== null) {
    toast.success(`"${fileName}" moved to ${destName}.`);
    getModal()?.hide();
    window._reloadCurrentFolder?.();
  }
}

// ── Init ─────────────────────────────────────────────────────────────────────

/**
 * Wire up the Confirm button and clean up on modal close.
 * Call once from main.js after DOMContentLoaded.
 */
export function initMoveModal() {
  const modalEl = document.getElementById(MODAL_ID);
  if (!modalEl) return;

  // Give confirm button a stable id
  const confirmBtn = modalEl.querySelector('.modal-footer .btn-primary');
  if (confirmBtn) {
    confirmBtn.id = CONFIRM_ID;
    confirmBtn.removeAttribute('onclick');
    confirmBtn.addEventListener('click', handleMove);
  }

  // Reset state on close
  modalEl.addEventListener('hidden.bs.modal', () => {
    _targetFile     = null;
    _selectedFolder = null;
  });

  // Also expose confirmMove globally as fallback
  window.confirmMove = handleMove;
}