import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useFetch } from '../ui.jsx';

export function Login() {
  const { user, authenticate } = useAuth();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await authenticate(mode, f); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="page auth">
      <form className="auth-card" onSubmit={submit}>
        <h1>{mode === 'login' ? 'Log in' : 'Create account'}</h1>
        <p className="t2">Save favorites, build playlists and keep your listening history.</p>
        {mode === 'signup' && <input placeholder="Name" value={f.name} onChange={set('name')} autoComplete="name" required />}
        <input type="email" placeholder="Email" value={f.email} onChange={set('email')} autoComplete="email" required />
        <input type="password" placeholder="Password (6+ characters)" value={f.password} onChange={set('password')}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required />
        {err && <p className="error">{err}</p>}
        <button className="btn primary wide" disabled={busy}>{mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <button type="button" className="link-btn" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErr(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
        </button>
      </form>
    </div>
  );
}

export function Profile() {
  const { user, setUser, logout } = useAuth();
  const [me] = useFetch('/me');
  const [name, setName] = useState(user.name);
  const [msg, setMsg] = useState('');

  const save = async (e) => {
    e.preventDefault();
    try { setUser({ ...user, ...(await api.put('/me', { name })) }); setMsg('Saved'); }
    catch (x) { setMsg(x.message); }
  };
  return (
    <div className="page">
      <h1 className="page-title">Profile</h1>
      <div className="profile-head">
        <div className="avatar">{user.name[0].toUpperCase()}</div>
        <div><h2>{user.name}</h2><p className="t2">{user.email}</p></div>
      </div>
      <dl className="facts">
        <div><dt>Favorites</dt><dd>{me?.favorites ?? '–'}</dd></div>
        <div><dt>Playlists</dt><dd>{me?.playlists ?? '–'}</dd></div>
        <div><dt>Songs played</dt><dd>{me?.plays ?? '–'}</dd></div>
      </dl>
      <form className="inline-form" onSubmit={save}>
        <input value={name} onChange={(e) => { setName(e.target.value); setMsg(''); }} aria-label="Display name" />
        <button className="btn primary" disabled={!name.trim() || name === user.name}>Save name</button>
        {msg && <span className="t2">{msg}</span>}
      </form>
      <button className="btn danger" onClick={logout}>Log out</button>
    </div>
  );
}
