import { ApiError, apiErrorMessage } from './apiError.js';

export const API_URL = import.meta.env.VITE_API_URL;

// fetch() for public routes: parses JSON and throws an ApiError on failure
export async function apiGet(path, { signal } = {}) {
  const res = await fetch(`${API_URL}${path}`, { signal });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, apiErrorMessage(res.status, data));
  return data;
}

// POST without a token (login and register)
export async function apiPost(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, apiErrorMessage(res.status, data));
  return data;
}
