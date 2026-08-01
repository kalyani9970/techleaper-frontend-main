/**
 * components/modals/createFolder.js
 * Drives the existing #createFolderModal from the template.
 * - Populates #parentFolderSelect with real folders from the API
 * - On submit calls POST /api/folders
 * - Refreshes the folder grid and sidebar tree on success
 */

import { createFolder, getFolders } from '../../api/folders.api.js';
import { store } from '../../state/store.js';
import { toast } from '../../utils/toast.js';
import { renderFolderTree } from '../sidebar.js';

const MODAL_ID    = 'createFolderModal';
const INPUT_ID    = 'newFolderName';
const SELECT_ID   = 'parentFolderSelect';
const CREATE_BTN  = 'createFolderBtn';

let _bsModal = null;

function getModal() {
  if (_bsModal) return _bsModal;
  const el = document.getElementById(MODAL_ID);
  if (!el) return null;
  _bsModal = bootstrap.Modal.getOrCreateInstance(el);
  return _bsModal;
}

// ── Populate parent folder dropdown ──────────────────────────────────────────

async function populateParentSelect() {
  const select = document.getElementById(SELECT_ID);
  if (!select) return;

  // Always keep the root option
  select.innerHTML = `<option value="">/ (Root)</option>`;

  // Pre-select the folder the user is currently browsing
  const currentId = store.currentFolderId;

  // Load root-level folders for selection options
  const folders = await toast.try(
    () => getFolders(null),       // root folders only
    'Could not load folders'
  );

  if (!folders?.length) return;

  folders.forEach(f => {
    const id   = f.id   ?? f.Id;
    const name = f.folder_Name ?? f.Folder_Name ?? '';
    const opt  = document.createElement('option');
    opt.value   = id;
    opt.textContent = name;
    if (id === currentId) opt.selected = true;
    select.appendChild(opt);
  });

  // If currently inside a subfolder not in root list, add it too
  if (currentId && !folders.find(f => (f.id ?? f.Id) === currentId)) {
    const crumb = store.breadcrumb;
    const current = crumb[crumb.length - 1];
    if (current?.id) {
      const opt = document.createElement('option');
      opt.value = current.id;
      opt.textContent = current.name;
      opt.selected = true;
      select.appendChild(opt);
    }
  }
}

// ── Open ─────────────────────────────────────────────────────────────────────

export async function showCreateFolderModal() {
  const input = document.getElementById(INPUT_ID);
  if (input) {
    input.value = '';
    input.classList.remove('is-invalid');
  }

  await populateParentSelect();
  getModal()?.show();

  // Focus the input after modal is visible
  setTimeout(() => input?.focus(), 300);
}

// ── Submit ────────────────────────────────────────────────────────────────────

async function handleCreate() {
  const input  = document.getElementById(INPUT_ID);
  const select = document.getElementById(SELECT_ID);
  if (!input) return;

  const name     = input.value.trim();
  const parentId = select?.value ? parseInt(select.value, 10) : null;

  // Client-side validation
  if (!name) {
    input.classList.add('is-invalid');
    input.focus();
    return;
  }
  input.classList.remove('is-invalid');

  const btn = document.getElementById(CREATE_BTN);
  if (btn) { btn.disabled = true; btn.textContent = 'Creating…'; }

  const folderId = await toast.try(
    () => createFolder(name, parentId),
    'Create folder failed'
  );

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-folder-plus me-1"></i>Create';
  }

  if (folderId !== null) {
    toast.success(`Folder "${name}" created.`);
    getModal()?.hide();
    input.value = '';

    // Refresh the visible folder grid and sidebar tree
    window._reloadCurrentFolder?.();
    renderFolderTree();
  }
}

// ── Init ─────────────────────────────────────────────────────────────────────

/**
 * Wire up the modal's Create button and Enter-key shortcut.
 * Call once from main.js after DOMContentLoaded.
 */
export function initCreateFolderModal() {
  // Give the Create button a stable id so we can disable it during submit
  const modalEl = document.getElementById(MODAL_ID);
  if (!modalEl) return;

  // Find the primary submit button and assign id
  const footerBtn = modalEl.querySelector('.modal-footer .btn-primary');
  if (footerBtn) {
    footerBtn.id = CREATE_BTN;
    footerBtn.removeAttribute('onclick');
    footerBtn.addEventListener('click', handleCreate);
  }

  // Enter key in the name input also submits
  document.getElementById(INPUT_ID)?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handleCreate(); }
  });

  // Clear validation state when modal closes
  modalEl.addEventListener('hidden.bs.modal', () => {
    document.getElementById(INPUT_ID)?.classList.remove('is-invalid');
  });

  // Expose for the "New Folder" button in the files page toolbar
  window.showCreateFolderModal = showCreateFolderModal;
}