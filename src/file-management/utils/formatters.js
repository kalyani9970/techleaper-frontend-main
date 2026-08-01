/**
 * utils/formatters.js
 * Pure formatting helpers — no DOM, no API calls.
 */

/**
 * Formats a byte count into a human-readable string.
 * Matches the style used in the template: "2.4 MB", "890 KB", "44 KB"
 * @param {number} bytes
 * @returns {string}
 */
export function formatSize(bytes) {
  if (bytes == null || isNaN(bytes)) return '—';
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const val = bytes / Math.pow(1024, i);

  // Show 1 decimal for MB+, integer for KB and below
  const formatted = i >= 2 ? val.toFixed(1) : Math.round(val).toString();
  return `${formatted} ${units[i]}`;
}

/**
 * Formats an ISO date string or Date object into a short readable date.
 * Examples: "Jun 4, 2025", "Today", "Yesterday"
 * @param {string|Date} value
 * @returns {string}
 */
export function formatDate(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '—';

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysDiff = Math.floor((todayStart - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000);

  if (daysDiff === 0) return 'Today';
  if (daysDiff === 1) return 'Yesterday';

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Formats a date as a relative time string for activity feeds.
 * Examples: "2 hours ago", "3 days ago", "Jun 4, 2025"
 * @param {string|Date} value
 * @returns {string}
 */
export function formatRelative(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1)   return 'Just now';
  if (diffMins < 60)  return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7)   return `${diffDays} days ago`;

  return formatDate(date);
}

/**
 * Truncates a filename for display, keeping the extension visible.
 * e.g. "very_long_document_name.pdf" → "very_long_doc….pdf"
 * @param {string} name
 * @param {number} maxLen
 * @returns {string}
 */
export function truncateFilename(name = '', maxLen = 24) {
  if (name.length <= maxLen) return name;
  const dotIdx = name.lastIndexOf('.');
  if (dotIdx === -1) return name.slice(0, maxLen - 1) + '…';
  const ext = name.slice(dotIdx);           // e.g. ".pdf"
  const base = name.slice(0, dotIdx);
  const allowedBase = maxLen - ext.length - 1;
  return base.slice(0, allowedBase) + '…' + ext;
}