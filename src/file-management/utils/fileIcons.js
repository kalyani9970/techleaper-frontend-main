/**
 * utils/fileIcons.js
 * Maps file extensions → Bootstrap Icon class + CSS ft-* color class.
 * Classes match exactly what the HTML template defines (.ft-img, .ft-pdf, etc.)
 */

/** @type {Record<string, { icon: string, cls: string }>} */
const EXT_MAP = {
  // Images
  jpg:  { icon: 'bi-file-earmark-image', cls: 'ft-img' },
  jpeg: { icon: 'bi-file-earmark-image', cls: 'ft-img' },
  png:  { icon: 'bi-file-earmark-image', cls: 'ft-img' },
  gif:  { icon: 'bi-file-earmark-image', cls: 'ft-img' },
  svg:  { icon: 'bi-file-earmark-image', cls: 'ft-img' },
  webp: { icon: 'bi-file-earmark-image', cls: 'ft-img' },
  bmp:  { icon: 'bi-file-earmark-image', cls: 'ft-img' },

  // PDF
  pdf:  { icon: 'bi-file-earmark-pdf', cls: 'ft-pdf' },

  // Documents
  doc:  { icon: 'bi-file-earmark-word',       cls: 'ft-doc' },
  docx: { icon: 'bi-file-earmark-word',       cls: 'ft-doc' },
  xls:  { icon: 'bi-file-earmark-excel',      cls: 'ft-doc' },
  xlsx: { icon: 'bi-file-earmark-excel',      cls: 'ft-doc' },
  ppt:  { icon: 'bi-file-earmark-ppt',        cls: 'ft-doc' },
  pptx: { icon: 'bi-file-earmark-ppt',        cls: 'ft-doc' },
  txt:  { icon: 'bi-file-earmark-text',       cls: 'ft-doc' },
  csv:  { icon: 'bi-file-earmark-spreadsheet',cls: 'ft-doc' },
  sql:  { icon: 'bi-file-earmark-code',       cls: 'ft-doc' },
  json: { icon: 'bi-file-earmark-code',       cls: 'ft-doc' },
  xml:  { icon: 'bi-file-earmark-code',       cls: 'ft-doc' },
  html: { icon: 'bi-file-earmark-code',       cls: 'ft-doc' },
  css:  { icon: 'bi-file-earmark-code',       cls: 'ft-doc' },
  js:   { icon: 'bi-file-earmark-code',       cls: 'ft-doc' },
  ts:   { icon: 'bi-file-earmark-code',       cls: 'ft-doc' },
  md:   { icon: 'bi-file-earmark-text',       cls: 'ft-doc' },

  // Archives
  zip:  { icon: 'bi-file-earmark-zip', cls: 'ft-zip' },
  rar:  { icon: 'bi-file-earmark-zip', cls: 'ft-zip' },
  gz:   { icon: 'bi-file-earmark-zip', cls: 'ft-zip' },
  tar:  { icon: 'bi-file-earmark-zip', cls: 'ft-zip' },
  '7z': { icon: 'bi-file-earmark-zip', cls: 'ft-zip' },

  // Video
  mp4:  { icon: 'bi-file-earmark-play', cls: 'ft-vid' },
  mov:  { icon: 'bi-file-earmark-play', cls: 'ft-vid' },
  avi:  { icon: 'bi-file-earmark-play', cls: 'ft-vid' },
  mkv:  { icon: 'bi-file-earmark-play', cls: 'ft-vid' },
  webm: { icon: 'bi-file-earmark-play', cls: 'ft-vid' },

  // Audio
  mp3:  { icon: 'bi-file-earmark-music', cls: 'ft-aud' },
  wav:  { icon: 'bi-file-earmark-music', cls: 'ft-aud' },
  ogg:  { icon: 'bi-file-earmark-music', cls: 'ft-aud' },
  flac: { icon: 'bi-file-earmark-music', cls: 'ft-aud' },
  m4a:  { icon: 'bi-file-earmark-music', cls: 'ft-aud' },
};

const FALLBACK = { icon: 'bi-file-earmark', cls: 'ft-other' };

/**
 * Returns icon class and color class for a file extension.
 * @param {string} ext  - with or without leading dot, e.g. '.pdf' or 'pdf'
 * @returns {{ icon: string, cls: string }}
 */
export function getFileIcon(ext = '') {
  const clean = ext.replace(/^\./, '').toLowerCase();
  return EXT_MAP[clean] ?? FALLBACK;
}

/**
 * Renders a colored icon element HTML string for use in grid/list.
 * @param {string} ext
 * @param {'sm'|'lg'} size  — 'sm' = 30px list row, 'lg' = 48px grid card
 */
export function fileIconHtml(ext, size = 'lg') {
  const { icon, cls } = getFileIcon(ext);
  if (size === 'sm') {
    return `<div class="file-icon-sm ${cls}"><i class="bi ${icon}"></i></div>`;
  }
  return `<div class="file-thumb ${cls}"><i class="bi ${icon}"></i></div>`;
}