/**
 * api/client.js
 * Thin fetch wrapper that:
 *  - Prepends API_BASE_URL automatically
 *  - Unwraps the backend's API_Response<T> envelope  { isSuccess, data, message, errors }
 *  - Throws a structured ApiError on failure so callers can catch cleanly
 */

import { API_BASE_URL } from '../config.js';

export class ApiError extends Error {
  constructor(message, errors = [], status = 0) {
    super(message);
    this.name = 'ApiError';
    this.errors = errors;   // string[]
    this.status = status;
  }
}

/**
 * Core request helper.
 * @param {string} path   - e.g. '/api/files/search'
 * @param {RequestInit} options
 * @returns {Promise<any>} - the unwrapped `data` field from API_Response
 */
async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  
  // 💡 Secure Injection: Pull token out of storage at request time
  const authToken = sessionStorage.getItem('auth_token');
  const dynamicHeaders = {};

  if (authToken) {
    dynamicHeaders['Authorization'] = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...dynamicHeaders, // 👈 Token automatically added to all outgoing calls
        ...options.headers,
      },
    });
  } catch (networkErr) {
    throw new ApiError('Network error — is the backend running?', [networkErr.message]);
  }

  // File/stream responses (download, preview) — return raw Response
  if (options._rawResponse) return response;

  // Parse JSON envelope
  let json;
  try {
    json = await response.json();
  } catch {
    throw new ApiError(`Unexpected response (HTTP ${response.status})`, [], response.status);
  }

// Backend returns { status, data, message, error }
if (!json.Status || !response.ok) {
  const errDetail = json.Error;
  const errors = Array.isArray(errDetail) ? errDetail : (errDetail ? [String(errDetail)] : []);
  throw new ApiError(
    json.Message || `Request failed (HTTP ${response.status})`,
    errors,
    response.status
  );
}
return json.Data ?? json;
}
// ── Convenience methods ───────────────────────────────────────────────────────

export const get = (path, params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  ).toString();
  return request(qs ? `${path}?${qs}` : path, { method: 'GET' });
};

export const post = (path, body) =>
  request(path, { method: 'POST', body: JSON.stringify(body) });

export const postForm = (path, formData) =>
  request(path, { method: 'POST', body: formData });

export const put = (path, body) =>
  request(path, { method: 'PUT', body: JSON.stringify(body) });

export const del = (path, params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
  ).toString();
  return request(qs ? `${path}?${qs}` : path, { method: 'DELETE' });
};

/** Use for download/preview — returns the raw fetch Response */
export const getRaw = (path, params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
  ).toString();
  return request(qs ? `${path}?${qs}` : path, { method: 'GET', _rawResponse: true });
};