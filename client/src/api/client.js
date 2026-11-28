// Every call to the backend goes through this file. Endpoints match docs/api-contract.md.
import { useMemo } from 'react';
import { useSession } from '../auth/SessionProvider.jsx';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Called when a protected request returns 401 (set by SessionProvider).
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// token: Bearer token, or null for public calls.
// handle401: when false, a 401 is just thrown (used by login/signup/me).
export async function request(path, { method = 'GET', body, token, handle401 = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach the server. Is the backend running?');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && handle401) onUnauthorized();
    throw new ApiError(
      res.status,
      data?.error || 'error',
      data?.message || `Request failed (${res.status})`,
    );
  }
  return data;
}

// Public auth calls. A 401 here (wrong password) must show on the page, not redirect.
export const authApi = {
  signup: (email, password) =>
    request('/auth/signup', { method: 'POST', body: { email, password }, handle401: false }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password }, handle401: false }),
  me: (token) => request('/auth/me', { token, handle401: false }),
};

// Protected calls, bound to a token.
function makeApi(token) {
  const call = (path, opts = {}) => request(path, { ...opts, token });
  return {
    listAccounts: () => call('/accounts'),
    getAccount: (id) => call(`/accounts/${id}`),
    createAccount: (body) => call('/accounts', { method: 'POST', body }),

    listCategories: () => call('/categories'),
    createCategory: (body) => call('/categories', { method: 'POST', body }),
    renameCategory: (id, name) => call(`/categories/${id}`, { method: 'PUT', body: { name } }),
    deleteCategory: (id) => call(`/categories/${id}`, { method: 'DELETE' }),

    listTransactions: (accountId) => call(`/accounts/${accountId}/transactions`),
    getTransaction: (id) => call(`/transactions/${id}`),
    createTransaction: (body) => call('/transactions', { method: 'POST', body }),
    updateTransaction: (id, body) => call(`/transactions/${id}`, { method: 'PUT', body }),
    deleteTransaction: (id) => call(`/transactions/${id}`, { method: 'DELETE' }),

    getBudget: (month) => call(`/budget/${month}`),
    setBudgeted: (month, categoryId, budgeted) =>
      call(`/budget/${month}/categories/${categoryId}`, { method: 'PUT', body: { budgeted } }),
  };
}

// Hook: the API functions bound to the current session's token.
export function useApi() {
  const { accessToken } = useSession();
  return useMemo(() => makeApi(accessToken), [accessToken]);
}
