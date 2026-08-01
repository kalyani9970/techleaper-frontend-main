/**
 * api/files.api.js
 * Every function maps 1-to-1 to a real FilesController endpoint.
 * No invented APIs. All params match the backend request models exactly.
 * * NOTE: Company_Id parameters have been securely stripped. The backend 
 * now resolves multi-tenant routing contexts natively using secure JWT sub claims.
 */

import { get, post, postForm, put, del, getRaw } from './client.js';

// ── Upload ────────────────────────────────────────────────────────────────────

/**
 * POST /api/files/upload
 * @param {File} file
 * @param {number|null} folderId
 * @returns {Promise<number>} fileId
 */
export async function uploadFile(file, folderId = null) {
  const fd = new FormData();
  fd.append('File', file);
  if (folderId) fd.append('Folder_Id', folderId);
  return postForm('/api/files/upload', fd);
}

/**
 * POST /api/files/upload/multiple
 * @param {File[]} files
 * @param {number|null} folderId
 * @returns {Promise<number[]>} fileIds
 */
export async function uploadMultipleFiles(files, folderId = null) {
  const fd = new FormData();
  files.forEach(f => fd.append('Files', f));
  if (folderId) fd.append('Folder_Id', folderId);
  return postForm('/api/files/upload/multiple', fd);
}

/**
 * POST /api/files/chunk-upload
 * Sends one chunk. Returns null until the final chunk merges the file.
 * @returns {Promise<number|null>} finalFileId or null
 */
export async function uploadChunk({
  chunk,
  chunkNumber,
  totalChunks,
  uploadGuid,
  fileName,
  totalFileSize,
  folderId = null,
}) {
  const fd = new FormData();
  fd.append('Chunk', chunk);
  fd.append('ChunkNumber', chunkNumber);
  fd.append('TotalChunks', totalChunks);
  fd.append('UploadGuid', uploadGuid);
  fd.append('FileName', fileName);
  fd.append('TotalFileSize', totalFileSize);
  if (folderId) fd.append('Folder_Id', folderId);
  return postForm('/api/files/chunk-upload', fd);
}

// ── Search / List ─────────────────────────────────────────────────────────────

/**
 * GET /api/files/search
 * All filter params are optional.
 * @returns {Promise<FileSearchResultDto[]>}
 */
export async function searchFiles({
  searchTerm,
  extension,
  createdBy,
  fromDate,
  toDate,
  folderId,
} = {}) {
  return get('/api/files/search', {
    searchTerm,
    extension,
    createdBy,
    fromDate: fromDate ? fromDate.toISOString() : undefined,
    toDate: toDate ? toDate.toISOString() : undefined,
    folderId,
  });
}

// ── File operations ───────────────────────────────────────────────────────────

/**
 * DELETE /api/files/{id}
 * Soft-deletes the file (moves to trash).
 */
export async function deleteFile(fileId) {
  return del(`/api/files/${fileId}`);
}

/**
 * GET /api/files/download/{id}
 * Returns a raw Response — caller must handle the blob.
 */
export async function downloadFile(fileId) {
  return getRaw(`/api/files/download/${fileId}`);
}

/**
 * GET /api/files/{id}/preview
 * Returns a raw Response for inline rendering.
 */
export async function getFilePreview(fileId) {
  return getRaw(`/api/files/${fileId}/preview`);
}

/**
 * POST /api/files/move
 */
export async function moveFile(fileId, newFolderId = null) {
  return post('/api/files/move', {
    File_Id: fileId,
    New_Folder_Id: newFolderId,
  });
}

/**
 * POST /api/files/copy
 * @returns {Promise<number>} new fileId
 */
export async function copyFile(fileId, targetFolderId = null) {
  return post('/api/files/copy', {
    File_Id: fileId,
    Target_Folder_Id: targetFolderId,
  });
}

/**
 * PUT /api/files/{id}/rename
 */
export async function renameFile(fileId, newFileName) {
  if (!newFileName?.trim()) throw new Error('File name cannot be empty.');
  return put(`/api/files/${fileId}/rename`, {
    New_File_Name: newFileName.trim(),
  });
}

// ── Sharing ───────────────────────────────────────────────────────────────────

/**
 * POST /api/files/{id}/share
 */
export async function shareFileWithUser(fileId, { userId, canView = true, canDownload = true, canEdit = false, canDelete = false }) {
  if (!userId) throw new Error('User ID is required.');
  return post(`/api/files/${fileId}/share`, {
    User_Id: userId,
    Can_View: canView,
    Can_Download: canDownload,
    Can_Edit: canEdit,
    Can_Delete: canDelete,
  });
}

/**
 * POST /api/files/{id}/share-link
 * @returns {Promise<string>} public URL
 */
export async function generateShareLink(fileId, { expiresInHours = null, password = null } = {}) {
  return post(`/api/files/${fileId}/share-link`, {
    Expires_In_Hours: expiresInHours,
    Password: password || null,
  });
}

// ── Version & Trash ───────────────────────────────────────────────────────────

/**
 * POST /api/files/{id}/version/restore
 */
export async function restoreFileVersion(fileId, versionNo) {
  return post(`/api/files/${fileId}/version/restore`, {
    Version_No: versionNo,
  });
}

/**
 * POST /api/files/{id}/trash/restore
 */
export async function restoreFileFromTrash(fileId) {
  return post(`/api/files/${fileId}/trash/restore`, {});
}

// ── Browser download helper ───────────────────────────────────────────────────

/**
 * Triggers a browser file download from a raw fetch Response.
 * @param {Response} response
 * @param {string} fallbackName
 */
export async function triggerDownload(response, fallbackName = 'download') {
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const fileName = match ? match[1] : fallbackName;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}