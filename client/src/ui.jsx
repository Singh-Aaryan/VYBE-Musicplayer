import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ListPlus, ListEnd, ListMusic, MoreHorizontal, Music, Pause, Play, Trash2, Plus } from 'lucide-react';
import { api } from './api.js';
import { useAuth } from './AuthContext.jsx';
import { usePlayer } from './PlayerContext.jsx';

export const fmt = (s) => {
  if (!s || !isFinite(s)) return '0:00';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export function useFetch(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const reload = useCallback(() => api.get(path).then(setData).catch((e) => setError(e.message)), [path]);
  useEffect(() => { setData(null); setError(null); reload(); }, [reload]);
  return [data, reload, error];
}

export function Cover({ src, round, className = '' }) {
  const [bad, setBad] = useState(false);
  const cls = `cover ${round ? 'round' : ''} ${className}`;
  return src && !bad
    ? <img className={cls} src={src} alt="" loading="lazy" onError={() => setBad(true)} />
    : <div className={`${cls} ph`}><Music /></div>;
}

export const Empty = ({ title, hint }) => (
  <div className="empty"><Music size={34} /><h3>{title}</h3>{hint && <p>{hint}</p>}</div>
);

export const Section = ({ title, to, children }) => (
  <section className="section">
    <div className="section-head">
      <h2>{title}</h2>
      {to && <Link to={to}>See all</Link>}
    </div>
    {children}
  </section>
);

export const Shelf = ({ children }) => <div className="shelf">{children}</div>;

export function SongCard({ song, songs, index }) {
  const { playList, song: cur, playing } = usePlayer();
  const on = cur?.id === song.id && playing;
  return (
    <div className="card">
      <button className="art-btn" onClick={() => playList(songs, index)} aria-label={`Play ${song.title}`}>
        <Cover src={song.cover} />
        <span className="art-play">{on ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</span>
      </button>
      <Link to={`/song/${song.id}`} className="t1">{song.title}</Link>
      <Link to={`/artist/${song.artist_id}`} className="t2">{song.artist}</Link>
    </div>
  );
}

export const AlbumCard = ({ album }) => (
  <Link to={`/album/${album.id}`} className="card">
    <Cover src={album.cover} />
    <span className="t1">{album.title}</span>
    <span className="t2">{album.artist}</span>
  </Link>
);

export const ArtistCard = ({ artist }) => (
  <Link to={`/artist/${artist.id}`} className="card artist-card">
    <Cover src={artist.image} round />
    <span className="t1 center">{artist.name}</span>
  </Link>
);

export function Hero({ cover, round, title, sub, children }) {
  return (
    <div className="hero">
      <Cover src={cover} round={round} className="hero-art" />
      <div className="hero-info">
        <h1>{title}</h1>
        {sub && <div className="hero-sub">{sub}</div>}
        <div className="hero-actions">{children}</div>
      </div>
    </div>
  );
}

export function PlayButtons({ songs }) {
  const { playList, toggleShuffle, shuffle } = usePlayer();
  if (!songs?.length) return null;
  return (
    <>
      <button className="btn primary" onClick={() => playList(songs, 0)}><Play size={18} fill="currentColor" /> Play</button>
      <button className="btn" onClick={() => {
        const i = Math.floor(Math.random() * songs.length);
        if (!shuffle) toggleShuffle();
        playList(songs, i);
      }}>Shuffle</button>
    </>
  );
}

export function SongRow({ song, songs, index, onRemove, showAlbum = true }) {
  const { playList, song: cur, playing, playNext, addToQueue } = usePlayer();
  const { favs, toggleFav, playlists, refreshPlaylists, user } = useAuth();
  const [menu, setMenu] = useState(false);
  const isCur = cur?.id === song.id;
  const liked = favs.has(song.id);

  const addTo = async (p) => {
    await api.post(`/playlists/${p.id}/songs`, { songId: song.id }).catch(() => {});
    refreshPlaylists(); setMenu(false);
  };

  return (
    <div className={`row ${isCur ? 'cur' : ''}`} onDoubleClick={() => playList(songs, index)}>
      <button className="row-art" onClick={() => playList(songs, index)} aria-label={`Play ${song.title}`}>
        <Cover src={song.cover} />
        <span className="art-play">{isCur && playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</span>
      </button>
      <div className="row-main">
        <Link to={`/song/${song.id}`} className="t1">{song.title}</Link>
        <Link to={`/artist/${song.artist_id}`} className="t2">{song.artist}</Link>
      </div>
      {showAlbum && <Link to={song.album_id ? `/album/${song.album_id}` : '#'} className="row-album">{song.album}</Link>}
      <button className={`icon-btn heart ${liked ? 'on' : ''}`} onClick={() => toggleFav(song.id)} aria-label="Favorite">
        <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
      </button>
      <span className="row-dur">{fmt(song.duration)}</span>
      <div className="menu-wrap">
        <button className="icon-btn" onClick={() => setMenu(!menu)} aria-label="More"><MoreHorizontal size={20} /></button>
        {menu && (
          <>
            <div className="backdrop" onClick={() => setMenu(false)} />
            <div className="menu">
              <button onClick={() => { playNext(song); setMenu(false); }}><ListEnd size={16} /> Play next</button>
              <button onClick={() => { addToQueue(song); setMenu(false); }}><ListPlus size={16} /> Add to queue</button>
              {user && playlists.length > 0 && <div className="menu-label">Add to playlist</div>}
              {user && playlists.map((p) => (
                <button key={p.id} onClick={() => addTo(p)}><ListMusic size={16} /> {p.name}</button>
              ))}
              {onRemove && <button className="danger" onClick={() => { onRemove(song); setMenu(false); }}><Trash2 size={16} /> Remove</button>}
              {!user && <div className="menu-label">Log in to use playlists</div>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export const SongList = ({ songs, ...rest }) => (
  <div className="list">
    {songs.map((s, i) => <SongRow key={s.id} song={s} songs={songs} index={i} {...rest} />)}
  </div>
);

export { Plus };
