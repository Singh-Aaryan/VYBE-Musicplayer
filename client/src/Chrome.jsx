import { NavLink, Link } from 'react-router-dom';

import {
  Home,
  LayoutGrid,
  Search,
  Mic2,
  Disc3,
  Clock,
  Heart,
  ListMusic,
  User,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  ListOrdered,
  X,
  Library
} from 'lucide-react';

import { useAuth } from './AuthContext.jsx';
import { usePlayer } from './PlayerContext.jsx';
import { Cover, fmt } from './ui.jsx';

const nav = ({ isActive }) =>
  isActive ? 'nav active' : 'nav';

// ================= SIDEBAR =================

export function Sidebar() {

  const { user, playlists } = useAuth();

  return (

    <aside className="sidebar">

      <Link to="/" className="brand">
        <span className="brand-dot" />
        VYBE
      </Link>

      <NavLink to="/" end className={nav}>
        <Home size={20} /> Home
      </NavLink>

      <NavLink to="/browse" className={nav}>
        <LayoutGrid size={20} /> Browse
      </NavLink>

      <NavLink to="/search" className={nav}>
        <Search size={20} /> Search
      </NavLink>

      <div className="side-label">
        Library
      </div>

      <NavLink to="/artists" className={nav}>
        <Mic2 size={20} /> Artists
      </NavLink>

      <NavLink to="/albums" className={nav}>
        <Disc3 size={20} /> Albums
      </NavLink>

      <NavLink to="/recent" className={nav}>
        <Clock size={20} /> Recently Played
      </NavLink>

      <NavLink to="/favorites" className={nav}>
        <Heart size={20} /> Favorites
      </NavLink>

      <NavLink to="/playlists" end className={nav}>
        <ListMusic size={20} /> Playlists
      </NavLink>

      {playlists.length > 0 && (
        <div className="side-label">
          My playlists
        </div>
      )}

      <div className="side-playlists">

        {playlists.map((p) => (
          <NavLink
            key={p.id}
            to={`/playlists/${p.id}`}
            className={nav}
          >
            {p.name}
          </NavLink>
        ))}

      </div>

      <NavLink
        to={user ? '/profile' : '/login'}
        className={`${nav} side-user`}
      >
        <User size={20} />
        {user ? user.name : 'Log in'}
      </NavLink>

    </aside>

  );

}

// ================= TAB BAR =================

export function TabBar() {

  return (

    <nav className="tabbar">

      <NavLink to="/" end className={nav}>
        <Home size={22} />
        Home
      </NavLink>

      <NavLink to="/browse" className={nav}>
        <LayoutGrid size={22} />
        Browse
      </NavLink>

      <NavLink to="/library" className={nav}>
        <Library size={22} />
        Library
      </NavLink>

      <NavLink to="/search" className={nav}>
        <Search size={22} />
        Search
      </NavLink>

      <NavLink to="/profile" className={nav}>
        <User size={22} />
        Profile
      </NavLink>

    </nav>

  );

}

// ================= PLAYER =================

export function Player() {

  const p = usePlayer();

  const { favs, toggleFav } = useAuth();

  const s = p.song;

  const pct = p.dur
    ? (p.time / p.dur) * 100
    : 0;

  const vol = p.volume * 100;

  const RepeatIcon =
    p.repeat === 'one' ? Repeat1 : Repeat;

  return (

    <footer className={`player ${s ? '' : 'idle'}`}>

      {/* LEFT SECTION */}

      <div className="p-left">

        {s ? (

          <>

            <Link to={`/song/${s.id}`}>
              <Cover
                src={s.cover}
                className="p-art"
              />
            </Link>

            <div className="p-meta">

              <Link
                to={`/song/${s.id}`}
                className="t1"
              >
                {s.title}
              </Link>

              <Link
                to={`/artist/${s.artist_id}`}
                className="t2"
              >
                {s.artist}
              </Link>

            </div>

            <button
              className={`icon-btn heart ${
                favs.has(s.id) ? 'on' : ''
              }`}
              onClick={() => toggleFav(s.id)}
              aria-label="Favorite"
            >

              <Heart
                size={18}
                fill={
                  favs.has(s.id)
                    ? 'currentColor'
                    : 'none'
                }
              />

            </button>

          </>

        ) : (

          <span className="t2">
            Choose a song to start listening
          </span>

        )}

      </div>

      {/* CENTER SECTION */}

      <div className="p-center">

        <div className="p-controls">

          <button
            className={`icon-btn hide-sm ${
              p.shuffle ? 'accent' : ''
            }`}
            onClick={p.toggleShuffle}
            aria-label="Shuffle"
          >
            <Shuffle size={18} />
          </button>

          <button
            className="icon-btn hide-sm"
            onClick={p.prev}
            aria-label="Previous"
          >
            <SkipBack
              size={22}
              fill="currentColor"
            />
          </button>

          <button
            className="play-btn"
            onClick={p.toggle}
            aria-label={p.playing ? 'Pause' : 'Play'}
          >

            {p.playing ? (
              <Pause
                size={22}
                fill="currentColor"
              />
            ) : (
              <Play
                size={22}
                fill="currentColor"
              />
            )}

          </button>

          <button
            className="icon-btn"
            onClick={p.next}
            aria-label="Next"
          >
            <SkipForward
              size={22}
              fill="currentColor"
            />
          </button>

          <button
            className={`icon-btn hide-sm ${
              p.repeat !== 'off' ? 'accent' : ''
            }`}
            onClick={p.cycleRepeat}
            aria-label="Repeat"
          >
            <RepeatIcon size={18} />
          </button>

        </div>

        {/* SEEK BAR */}

        <div className="p-seek">

          <span className="p-time">
            {fmt(p.time)}
          </span>

          <input
            type="range"
            min="0"
            max={p.dur || 0}
            step="0.1"
            value={Math.min(p.time, p.dur || 0)}
            style={{
              '--v': `${pct}%`
            }}
            onChange={(e) => p.seek(+e.target.value)}
            aria-label="Seek"
          />

          <span className="p-time">
            {fmt(p.dur)}
          </span>

        </div>

      </div>

      {/* RIGHT SECTION */}

      <div className="p-right">

        <button
          className="icon-btn"
          onClick={() =>
            p.setVolume(p.volume ? 0 : 0.8)
          }
          aria-label="Mute"
        >

          {p.volume ? (
            <Volume2 size={18} />
          ) : (
            <VolumeX size={18} />
          )}

        </button>

        <input
          type="range"
          className="vol"
          min="0"
          max="1"
          step="0.01"
          value={p.volume}
          style={{
            '--v': `${vol}%`
          }}
          onChange={(e) =>
            p.setVolume(+e.target.value)
          }
          aria-label="Volume"
        />

        <button
          className={`icon-btn ${
            p.showQueue ? 'accent' : ''
          }`}
          onClick={() =>
            p.setShowQueue(!p.showQueue)
          }
          aria-label="Queue"
        >
          <ListOrdered size={20} />
        </button>

      </div>

    </footer>

  );

}

// ================= QUEUE PANEL =================

export function QueuePanel() {

  const p = usePlayer();

  return (

    <aside className={`queue ${
      p.showQueue ? 'open' : ''
    }`}>

      <div className="queue-head">

        <h3>Up Next</h3>

        <button
          className="icon-btn"
          onClick={() => p.setShowQueue(false)}
          aria-label="Close queue"
        >
          <X size={20} />
        </button>

      </div>

      {!p.queue.length && (

        <p className="t2 pad">
          Your queue is empty. Play a song or add one from its menu.
        </p>

      )}

      <div className="queue-list">

        {p.queue.map((s, i) => (

          <div
            key={`${s.id}-${i}`}
            className={`q-item ${
              i === p.idx ? 'cur' : ''
            }`}
          >

            <button
              className="q-main"
              onClick={() => p.setIdx(i)}
            >

              <Cover
                src={s.cover}
                className="q-art"
              />

              <span className="q-text">

                <span className="t1">
                  {s.title}
                </span>

                <span className="t2">
                  {s.artist}
                </span>

              </span>

            </button>

            {i !== p.idx && (

              <button
                className="icon-btn"
                onClick={() => p.removeFromQueue(i)}
                aria-label="Remove"
              >
                <X size={16} />
              </button>

            )}

          </div>

        ))}

      </div>

    </aside>

  );

}