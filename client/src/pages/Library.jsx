import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, Heart, ListMusic, Mic2, Disc3, ChevronRight, Plus, Trash2, Pencil } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Cover, Empty, Hero, PlayButtons, SongList, useFetch } from '../ui.jsx';

export function LibraryMenu() {
  const items = [
    ['/recent', Clock, 'Recently Played'], ['/favorites', Heart, 'Favorites'], ['/playlists', ListMusic, 'Playlists'],
    ['/artists', Mic2, 'Artists'], ['/albums', Disc3, 'Albums'],
  ];
  return (
    <div className="page">
      <h1 className="page-title">Library</h1>
      <div className="list">
        {items.map(([to, Icon, label]) => (
          <Link key={to} to={to} className="lib-item"><Icon size={22} /> {label} <ChevronRight size={18} /></Link>
        ))}
      </div>
    </div>
  );
}

export function Recent() {
  const [songs] = useFetch('/recent');
  return (
    <div className="page">
      <h1 className="page-title">Recently Played</h1>
      {songs && !songs.length && <Empty title="Nothing played yet" hint="Songs you listen to will show up here." />}
      {songs?.length > 0 && <><div className="hero-actions pad-b"><PlayButtons songs={songs} /></div><SongList songs={songs} /></>}
    </div>
  );
}

export function Favorites() {
  const [songs, reload] = useFetch('/favorites');
  const { toggleFav } = useAuth();
  return (
    <div className="page">
      <h1 className="page-title">Favorites</h1>
      {songs && !songs.length && <Empty title="No favorites yet" hint="Tap the heart on any song to save it here." />}
      {songs?.length > 0 && (
        <>
          <div className="hero-actions pad-b"><PlayButtons songs={songs} /></div>
          <SongList songs={songs} onRemove={async (s) => { await toggleFav(s.id); reload(); }} />
        </>
      )}
    </div>
  );
}

export function Playlists() {
  const { playlists, refreshPlaylists } = useAuth();
  const [name, setName] = useState('');
  const [err, setErr] = useState('');

  const create = async (e) => {
    e.preventDefault();
    try { await api.post('/playlists', { name }); setName(''); setErr(''); refreshPlaylists(); }
    catch (x) { setErr(x.message); }
  };
  return (
    <div className="page">
      <h1 className="page-title">Playlists</h1>
      <form className="inline-form" onSubmit={create}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" />
        <button className="btn primary" disabled={!name.trim()}><Plus size={18} /> Create</button>
      </form>
      {err && <p className="error">{err}</p>}
      {!playlists.length && <Empty title="No playlists yet" hint="Create one above, then add songs from the ⋯ menu." />}
      <div className="grid">
        {playlists.map((p) => (
          <Link key={p.id} to={`/playlists/${p.id}`} className="card">
            <Cover src={p.cover} />
            <span className="t1">{p.name}</span>
            <span className="t2">{p.track_count} songs</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function PlaylistDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { refreshPlaylists } = useAuth();
  const [p, reload, err] = useFetch(`/playlists/${id}`);

  if (err) return <div className="page"><Empty title="Playlist not found" /></div>;
  if (!p) return <div className="page"><div className="skeleton hero-skel" /></div>;

  const rename = async () => {
    const n = window.prompt('Playlist name', p.name);
    if (n?.trim()) { await api.put(`/playlists/${id}`, { name: n }); reload(); refreshPlaylists(); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    await api.del(`/playlists/${id}`); await refreshPlaylists(); nav('/playlists');
  };
  return (
    <div className="page">
      <Hero cover={p.songs.find((s) => s.cover)?.cover} title={p.name} sub={`${p.songs.length} songs`}>
        <PlayButtons songs={p.songs} />
        <button className="btn" onClick={rename}><Pencil size={16} /> Rename</button>
        <button className="btn danger" onClick={remove}><Trash2 size={16} /> Delete</button>
      </Hero>
      {!p.songs.length && <Empty title="This playlist is empty" hint="Use the ⋯ menu on any song and choose Add to playlist." />}
      <SongList songs={p.songs} onRemove={async (s) => { await api.del(`/playlists/${id}/songs/${s.id}`); reload(); refreshPlaylists(); }} />
    </div>
  );
}
