import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getToken, setToken } from './api.js';

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const nav = useNavigate();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [favs, setFavs] = useState(new Set());
  const [playlists, setPlaylists] = useState([]);

  const refreshFavs = useCallback(
    () => api.get('/favorites').then((f) => setFavs(new Set(f.map((s) => s.id)))).catch(() => {}), []);
  const refreshPlaylists = useCallback(
    () => api.get('/playlists').then(setPlaylists).catch(() => {}), []);
  const load = useCallback(() => Promise.all([refreshFavs(), refreshPlaylists()]), [refreshFavs, refreshPlaylists]);

  useEffect(() => {
    if (!getToken()) return setReady(true);
    api.get('/me').then((u) => { setUser(u); return load(); })
      .catch(() => setToken(null)).finally(() => setReady(true));
  }, [load]);

  const authenticate = async (mode, body) => {
    const r = await api.post(`/auth/${mode}`, body);
    setToken(r.token); setUser(r.user); await load();
  };
  const logout = () => { setToken(null); setUser(null); setFavs(new Set()); setPlaylists([]); nav('/'); };

  const toggleFav = async (id) => {
    if (!user) return nav('/login');
    const has = favs.has(id);
    const next = new Set(favs);
    has ? next.delete(id) : next.add(id);
    setFavs(next);
    try { has ? await api.del(`/favorites/${id}`) : await api.post(`/favorites/${id}`); }
    catch { setFavs(favs); }
  };

  return (
    <Ctx.Provider value={{ user, setUser, ready, favs, toggleFav, playlists, refreshPlaylists, authenticate, logout }}>
      {children}
    </Ctx.Provider>
  );
}
