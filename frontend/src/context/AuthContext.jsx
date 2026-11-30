import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, onUnauthorized, tokenStore } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!tokenStore.get());

  const logoutLocal = useCallback(() => { tokenStore.clear(); setUser(null); }, []);

  useEffect(() => {
    onUnauthorized(logoutLocal);
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, [logoutLocal]);

  const login = async (email, password) => {
    const { token, user: u } = await api('/auth/login', { method: 'POST', body: { email, password } });
    tokenStore.set(token);
    setUser(u);
    return u;
  };

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* token may already be invalid */ }
    logoutLocal();
  };

  /** Revokes every session for this account (all browsers/devices). */
  const logoutAll = async () => {
    try { await api('/auth/logout-all', { method: 'POST' }); } catch { /* still clear locally */ }
    logoutLocal();
  };

  const updateProfile = async (body) => {
    const { user: u } = await api('/auth/profile', { method: 'PUT', body });
    setUser(u);
    return u;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, logoutAll, updateProfile, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
