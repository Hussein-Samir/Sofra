import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';

const Ctx = createContext(null);
export function AuthProvider({ children }) {
  const { setLang } = useI18n();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try { setUser(await api.get('/auth/me')); } catch { setUser(null); } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const accept = (u) => { setUser(u); if (u?.language) setLang(u.language); return u; };
  const value = {
    user, loading, refresh,
    login: async (email, password) => accept(await api.post('/auth/login', { email, password })),
    register: async (body) => accept(await api.post('/auth/register', body)),
    logout: async () => { await api.post('/auth/logout'); setUser(null); },
    updateProfile: async (body) => accept(await api.patch('/auth/me', body)),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
