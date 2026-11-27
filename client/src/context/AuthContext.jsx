import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    // The client has no sign-in screen: open a demo session, seeding the
    // database on the server if this is a fresh install.
    const startDemoSession = async () => {
      const data = await api.post('/auth/demo', {});
      setToken(data.token);
      setUser(data.user);
    };
    try {
      if (getToken()) {
        try {
          const data = await api.get('/auth/me');
          setUser(data.user);
          return;
        } catch {
          clearToken();
        }
      }
      await startDemoSession();
    } catch (err) {
      clearToken();
      setUser(null);
      setError(err?.message || 'The server did not respond.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async ({ email, password, role = 'user' }) => {
    const data = await api.post('/auth/login', { email, password, role });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.post('/auth/register', payload);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // signing out locally is enough
    }
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, login, register, logout, refresh, setUser }),
    [user, loading, error, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
