/**
 * api/folders.api.js
 * Every function maps 1-to-1 to a real FoldersController endpoint.
 */

import { get, post, put, del } from './client.js';
import { COMPANY_ID } from '../config.js';

/**
 * POST /api/folders
 * @param {string} folderName
 * @param {number|null} parentFolderId
 * @returns {Promise<number>} folderId
 */
export async function createFolder(folderName, parentFolderId = null) {
  if (!folderName?.trim()) throw new Error('Folder name cannot be empty.');
  return post('/api/folders', {
    Folder_Name: folderName.trim(),
    Company_Id: COMPANY_ID,
    Parent_Folder_Id: parentFolderId || null,
  });
}

/**
 * GET /api/folders
 * Returns folders at a specific level (children of parentFolderId, or root if null).
 * @param {number|null} parentFolderId
 * @returns {Promise<FolderDto[]>}  [{ id, folder_Name, parent_Folder_Id }]
 */
export async function getFolders(parentFolderId = null) {
  return get('/api/folders', {
    companyId: COMPANY_ID,
    parentFolderId: parentFolderId ?? undefined,
  });
}

/**
 * GET /api/folders/tree
 * Returns fully nested folder tree for sidebar rendering.
 * @returns {Promise<FolderNodeDto[]>}  [{ id, folder_Name, parent_Folder_Id, children[] }]
 */
export async function getFolderTree() {
  return get('/api/folders/tree', { companyId: COMPANY_ID });
}

/**
 * PUT /api/folders/{id}
 * @param {number} folderId
 * @param {string} newFolderName
 */
export async function renameFolder(folderId, newFolderName) {
  if (!newFolderName?.trim()) throw new Error('Folder name cannot be empty.');
  return put(`/api/folders/${folderId}`, {
    New_Folder_Name: newFolderName.trim(),
    Company_Id: COMPANY_ID,
  });
}

/**
 * DELETE /api/folders/{id}
 * Soft-deletes the folder.
 */
export async function deleteFolder(folderId) {
  return del(`/api/folders/${folderId}`, { companyId: COMPANY_ID });
}

/**
 * POST /api/folders/move
 * @param {number} folderId
 * @param {number|null} newParentFolderId  — null moves to root
 */
export async function moveFolder(folderId, newParentFolderId = null) {
  return post('/api/folders/move', {
    Folder_Id: folderId,
    New_Parent_Folder_Id: newParentFolderId || null,
    Company_Id: COMPANY_ID,
  });
}