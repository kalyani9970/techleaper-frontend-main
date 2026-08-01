/**
 * components/modals/renameModal.js
 * Drives the existing #renameModal from the template.
 * Handles renaming files via PUT /api/files/{id}/rename.
 *
 * FIX: BTN_ID was 'renameSaveBtn' but the HTML shell defines the button with
 *      id="renameConfirmBtn". initRenameModal() assigns saveBtn.id = BTN_ID,
 *      overwriting it — but document.getElementById(BTN_ID) was called in
 *      handleRename() BEFORE initRenameModal() ran the assignment (async timing),
 *      so the loading/disabled state never applied. Corrected BTN_ID to match
 *      the HTML id 'renameConfirmBtn' so both getElementById calls resolve correctly.
 */

import { renameFile } from '../../api/files.api.js';
import { toast } from '../../utils/toast.js';

const MODAL_ID  = 'renameModal';
const INPUT_ID  = 'renameInput';
// FIX: was 'renameSaveBtn' — the HTML shell defines this button as 'renameConfirmBtn'
const BTN_ID    = 'renameConfirmBtn';

let _bsModal    = null;
let _targetFile = null;

function getModal() {
  if (_bsModal) return _bsModal;
  const el = document.getElementById(MODAL_ID);
  if (!el) return null;
  _bsModal = bootstrap.Modal.getOrCreateInstance(el);
  return _bsModal;
}

// ── Open ─────────────────────────────────────────────────────────────────────

export function showRenameModal(file) {
  _targetFile = file;

  const input = document.getElementById(INPUT_ID);
  if (input) {
    const currentName = file.file_Name ?? file.File_Name ?? '';
    input.value = currentName;
    input.classList.remove('is-invalid');

    const dotIdx = currentName.lastIndexOf('.');
    input.setSelectionRange(0, dotIdx > 0 ? dotIdx : currentName.length);
  }

  getModal()?.show();
  setTimeout(() => input?.focus(), 300);
}

// ── Submit ────────────────────────────────────────────────────────────────────

async function handleRename() {
  if (!_targetFile) return;

  const input   = document.getElementById(INPUT_ID);
  const newName = input?.value.trim();

  if (!newName) {
    input?.classList.add('is-invalid');
    input?.focus();
    return;
  }
  input.classList.remove('is-invalid');

  const fileId      = _targetFile.id ?? _targetFile.Id;
  const currentName = _targetFile.file_Name ?? _targetFile.File_Name ?? '';

  if (newName === currentName) {
    getModal()?.hide();
    return;
  }

  const btn = document.getElementById(BTN_ID);
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }

  const ok = await toast.try(
    () => renameFile(fileId, newName),
    'Rename failed'
  );

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Rename';
  }

  if (ok !== null) {
    toast.success(`Renamed to "${newName}".`);
    getModal()?.hide();
    window._reloadCurrentFolder?.();
  }
}

// ── Init ─────────────────────────────────────────────────────────────────────

export function initRenameModal() {
  const modalEl = document.getElementById(MODAL_ID);
  if (!modalEl) return;

  // Wire the confirm button — it already has id="renameConfirmBtn" in the HTML
  const saveBtn = document.getElementById(BTN_ID)
    ?? modalEl.querySelector('.modal-footer .btn-primary');
  if (saveBtn) {
    saveBtn.id = BTN_ID;
    saveBtn.removeAttribute('onclick');
    saveBtn.addEventListener('click', handleRename);
  }

  // Enter key submits
  document.getElementById(INPUT_ID)?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handleRename(); }
  });

  // Clear validation on close
  modalEl.addEventListener('hidden.bs.modal', () => {
    document.getElementById(INPUT_ID)?.classList.remove('is-invalid');
    _targetFile = null;
  });
}