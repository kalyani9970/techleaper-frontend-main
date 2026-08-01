/**
 * components/contextMenu.js
 * Wires the existing #contextMenu element from the template to real file actions.
 *
 * FIX: The HTML shell uses onclick="window._ctxAction?.('open')" but the original
 *      initContextMenu() regex was /ctxAction\('([^']+)'\)/ — this NEVER matched
 *      the "window._ctxAction?.(" pattern, so no event listeners were ever bound
 *      and every right-click menu item was permanently dead.
 *      Fixed by: (1) exposing window._ctxAction directly, and (2) using a simpler
 *      regex that extracts the action string from any ctxAction call variant.
 */

import { store, storeSet } from '../state/store.js';
import {
  openPreview, openShare, openRename, openMove, openVersions,
} from './fileGrid.js';
import { deleteFile, downloadFile, copyFile, generateShareLink, triggerDownload } from '../api/files.api.js';
import { toast } from '../utils/toast.js';

// ── Show / Hide ───────────────────────────────────────────────────────────────

const MENU_ID = 'contextMenu';

function getMenu() {
  return document.getElementById(MENU_ID);
}

export function showContextMenu(e) {
  e.preventDefault();
  const menu = getMenu();
  if (!menu) return;

  const x = Math.min(e.clientX, window.innerWidth  - 185);
  const y = Math.min(e.clientY, window.innerHeight - 310);

  menu.style.left = `${x}px`;
  menu.style.top  = `${y}px`;
  menu.classList.add('show');
}

export function hideContextMenu() {
  getMenu()?.classList.remove('show');
}

// ── Action dispatch ───────────────────────────────────────────────────────────

async function ctxAction(action) {
  hideContextMenu();

  const file = store.contextTarget;
  if (!file) return;

  const id   = file.id   ?? file.Id;
  const name = file.file_Name ?? file.File_Name ?? 'file';

  switch (action) {
    case 'open':
    case 'preview':
      openPreview(file);
      break;

    case 'download': {
      const resp = await toast.try(
        () => downloadFile(id),
        'Download failed'
      );
      if (resp) {
        await triggerDownload(resp, name);
        toast.success('Download started.');
      }
      break;
    }

    case 'share':
      openShare(file);
      break;

    case 'copy-link': {
      const link = await toast.try(
        () => generateShareLink(id),
        'Could not generate link'
      );
      if (link) {
        try {
          await navigator.clipboard.writeText(link);
          toast.success('Share link copied to clipboard!');
        } catch {
          toast.info(`Link: ${link}`);
        }
      }
      break;
    }

    case 'rename':
      openRename(file);
      break;

    case 'move':
      openMove(file);
      break;

    case 'copy': {
      const newId = await toast.try(
        () => copyFile(id, store.currentFolderId),
        'Copy failed'
      );
      if (newId !== null) {
        toast.success(`"${name}" copied.`);
        window._reloadCurrentFolder?.();
      }
      break;
    }

    case 'version':
      openVersions(file);
      break;

    case 'delete':
      if (confirm(`Delete "${name}"? It will be moved to Recycle Bin.`)) {
        const ok = await toast.try(
          () => deleteFile(id),
          'Delete failed'
        );
        if (ok !== null) {
          toast.success(`"${name}" moved to Recycle Bin.`);
          window._onFileTrashed?.(file);
          window._reloadCurrentFolder?.();
        }
      }
      break;

    default:
      console.warn('[contextMenu] Unknown action:', action);
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

export function initContextMenu() {
  const menu = getMenu();
  if (!menu) return;

  // FIX: The HTML uses onclick="window._ctxAction?.('open')".
  // We now expose window._ctxAction so those inline handlers work directly.
  // Also re-bind any items where the inline onclick may be stripped/blocked.
  window._ctxAction = ctxAction;

  // Additionally wire via event listeners using a corrected regex that matches
  // the actual onclick pattern "window._ctxAction?.('action')"
  menu.querySelectorAll('.fm-ctx-item[onclick]').forEach(el => {
    const onclick = el.getAttribute('onclick') ?? '';
    // Match the action string inside any ctxAction call variant
    const match = onclick.match(/'([^']+)'\s*\)/);
    if (!match) return;
    const action = match[1];
    el.removeAttribute('onclick');
    el.addEventListener('click', () => ctxAction(action));
  });

  // Click outside → hide
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) hideContextMenu();
  });

  // Scroll → hide
  document.addEventListener('scroll', hideContextMenu, true);

  // Expose for fileGrid.js (called from oncontextmenu on file cards)
  window._showContextMenu = showContextMenu;

  // Expose as both names for safety
  window.ctxAction = ctxAction;
}