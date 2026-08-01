/**
 * utils/toast.js
 * Thin wrapper around the Bootstrap Toast that already exists in the HTML template.
 * Drives the existing #toast / #toastMessage elements — no new DOM added.
 *
 * Usage:
 *   import { showToast } from '../utils/toast.js';
 *   showToast('File uploaded successfully.', 'success');
 *   showToast('Something went wrong.', 'error');
 */

/** @type {bootstrap.Toast|null} */
let _bsToast = null;

/**
 * Returns (and lazily initialises) the Bootstrap Toast instance.
 * Safe to call before DOMContentLoaded if needed — will initialise on first use.
 */
function getToastInstance() {
  if (_bsToast) return _bsToast;
  const el = document.getElementById('toast');
  if (!el) return null;
  _bsToast = new bootstrap.Toast(el, { delay: 3500, autohide: true });
  return _bsToast;
}

/**
 * @typedef {'success'|'error'|'warning'|'info'} ToastType
 */

const TYPE_CONFIG = {
  success: { bg: 'bg-success',  icon: 'bi-check-circle-fill' },
  error:   { bg: 'bg-danger',   icon: 'bi-x-circle-fill'     },
  warning: { bg: 'bg-warning',  icon: 'bi-exclamation-triangle-fill' },
  info:    { bg: 'bg-primary',  icon: 'bi-info-circle-fill'  },
};

/**
 * Shows a Bootstrap toast notification.
 * @param {string}    message
 * @param {ToastType} [type='info']
 */
export function showToast(message, type = 'info') {
  const toastEl   = document.getElementById('toast');
  const messageEl = document.getElementById('toastMessage');
  if (!toastEl || !messageEl) {
    console.warn('[toast] #toast element not found in DOM.');
    return;
  }

  const { bg, icon } = TYPE_CONFIG[type] ?? TYPE_CONFIG.info;

  // Update classes — remove all previous type bg colours first
  toastEl.classList.remove('bg-success', 'bg-danger', 'bg-warning', 'bg-primary', 'text-white');
  toastEl.classList.add(bg, 'text-white');

  // Update message with an icon prefix
  messageEl.innerHTML = `<i class="bi ${icon} me-2"></i>${message}`;

  // Re-init if element was re-rendered (edge case after page switches)
  _bsToast = new bootstrap.Toast(toastEl, { delay: 3500, autohide: true });
  _bsToast.show();
}

/**
 * Convenience wrappers.
 */
export const toast = {
  success: (msg) => showToast(msg, 'success'),
  error:   (msg) => showToast(msg, 'error'),
  warning: (msg) => showToast(msg, 'warning'),
  info:    (msg) => showToast(msg, 'info'),

  /** Wraps an async operation — shows error toast on failure, returns result or null. */
  async try(fn, errorPrefix = 'Error') {
    try {
      return await fn();
    } catch (err) {
      const detail = err?.errors?.join(' ') || err?.message || String(err);
      showToast(`${errorPrefix}: ${detail}`, 'error');
      return null;
    }
  },
};