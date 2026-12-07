import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { ApiError, apiErrorMessage } from '../utils/apiError.js';

const API_URL = import.meta.env.VITE_API_URL;
const STORAGE_KEY = 'trippass-auth';
const AuthContext = createContext(null);

// Reads the saved session from localStorage, dropping it if the JWT has expired
function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved?.token) return null;

    // The middle part of a JWT is base64url-encoded JSON with an `exp` time
    const base64 = saved.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(base64));
    if (exp * 1000 <= Date.now()) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);
  const token = session?.token ?? null;

  // Called with the { access_token, user } reply from /auth/login or /auth/register
  const login = useCallback(({ access_token, user }) => {
    const next = { token: access_token, user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  // fetch() for protected routes: sends the JWT, parses JSON, and throws an
  // ApiError on failure. A 401 means the token is no longer valid, so log out.
  const authFetch = useCallback(
    async (path, { method = 'GET', body } = {}) => {
      const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (res.status === 401) {
        logout();
        throw new ApiError(401, 'Your session has expired. Please log in again.');
      }
      if (!res.ok) throw new ApiError(res.status, apiErrorMessage(res.status, data));
      return data;
    },
    [token, logout],
  );

  const value = useMemo(
    () => ({ token, user: session?.user ?? null, login, logout, authFetch }),
    [token, session, login, logout, authFetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
