import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react';

import { api, streamUrl } from './api.js';

const Ctx = createContext();

export const usePlayer = () => useContext(Ctx);

// ================= PLAYER PROVIDER =================

export function PlayerProvider({ children }) {

  const audioRef = useRef(null);
  const nextRef = useRef(null);

  if (!audioRef.current) {
    audioRef.current = new Audio();
  }

  const audio = audioRef.current;

  const [queue, setQueue] = useState([]);
  const [idx, setIdx] = useState(-1);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);

  const [volume, setVolume] = useState(
    () => Number(localStorage.getItem('vol') ?? 0.8)
  );

  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off');
  const [showQueue, setShowQueue] = useState(false);

  const song = queue[idx] || null;

  // ================= AUDIO EVENTS =================

  useEffect(() => {

    const on = {

      timeupdate: () => {
        setTime(audio.currentTime || 0);
      },

      loadedmetadata: () => {
        setDur(audio.duration || 0);
      },

      durationchange: () => {
        setDur(audio.duration || 0);
      },

      play: () => {
        setPlaying(true);
      },

      pause: () => {
        setPlaying(false);
      },

      waiting: () => {
        setPlaying(false);
      },

      playing: () => {
        setPlaying(true);
      }

    };

    Object.entries(on).forEach(([event, handler]) => {
      audio.addEventListener(event, handler);
    });

    return () => {

      Object.entries(on).forEach(([event, handler]) => {
        audio.removeEventListener(event, handler);
      });

    };

  }, [audio]);

  // ================= VOLUME =================

  useEffect(() => {

    audio.volume = Math.max(0, Math.min(1, volume));

    localStorage.setItem('vol', volume);

  }, [audio, volume]);

  // ================= NEXT =================

  const next = useCallback((auto = false) => {

    if (!queue.length) return;

    // Repeat current song
    if (auto && repeat === 'one') {

      audio.currentTime = 0;

      audio.play().catch((error) => {
        console.warn('Playback error:', error);
      });

      return;
    }

    // Shuffle
    if (shuffle && queue.length > 1) {

      let n;

      do {
        n = Math.floor(Math.random() * queue.length);
      } while (n === idx);

      setIdx(n);
      return;

    }

    // Next song
    if (idx + 1 < queue.length) {

      setIdx(idx + 1);

    } else if (repeat === 'all') {

      setIdx(0);

    } else {

      audio.pause();
      setPlaying(false);

    }

  }, [queue, idx, shuffle, repeat, audio]);

  useEffect(() => {
    nextRef.current = next;
  }, [next]);

  // ================= PREVIOUS =================

  const prev = useCallback(() => {

    if (audio.currentTime > 3 || idx <= 0) {

      audio.currentTime = 0;
      setTime(0);

    } else {

      setIdx(idx - 1);

    }

  }, [idx, audio]);

  // ================= SONG CHANGED =================

  useEffect(() => {

    if (!song) return;

    setTime(0);
    setDur(song.duration || 0);
    setPlaying(false);

    audio.pause();

    audio.src = streamUrl(song.id);
    audio.load();

    audio.play().catch((error) => {

      console.warn('Audio playback error:', error);

      setPlaying(false);

    });

    // Update play count and recently played
    api.post(`/songs/${song.id}/play`).catch(() => {});

    // Media metadata
    if ('mediaSession' in navigator && 'MediaMetadata' in window) {

      navigator.mediaSession.metadata = new MediaMetadata({

        title: song.title || 'Unknown Song',

        artist: song.artist || 'Unknown Artist',

        album: song.album || '',

        artwork: song.cover
          ? [
              {
                src: song.cover,
                sizes: '480x480'
              }
            ]
          : []

      });

    }

  }, [song?.id, audio]);

  // ================= AUDIO END =================

  useEffect(() => {

    const onEnd = () => {
      nextRef.current?.(true);
    };

    audio.addEventListener('ended', onEnd);

    return () => {
      audio.removeEventListener('ended', onEnd);
    };

  }, [audio]);

  // ================= PLAY / PAUSE =================

  const toggle = useCallback(() => {

    if (!song) return;

    if (audio.paused) {

      audio.play().catch((error) => {
        console.warn('Playback error:', error);
      });

    } else {

      audio.pause();

    }

  }, [audio, song]);

  // ================= SEEK =================

  const seek = useCallback((t) => {

    if (!Number.isFinite(t)) return;

    const safeTime = Math.max(
      0,
      Math.min(t, Number.isFinite(audio.duration) ? audio.duration : t)
    );

    audio.currentTime = safeTime;

    setTime(safeTime);

  }, [audio]);

  // ================= PLAYLIST =================

  const playList = useCallback((songs, start = 0) => {

    if (!Array.isArray(songs) || !songs.length) return;

    if (
      song &&
      songs[start]?.id === song.id &&
      queue === songs
    ) {

      toggle();
      return;

    }

    setQueue(songs);
    setIdx(start);

  }, [song, queue, toggle]);

  // ================= ADD TO QUEUE =================

  const addToQueue = useCallback((s) => {

    if (!s?.id) return;

    setQueue((q) => {

      if (!q.length) {
        setIdx(0);
      }

      return [...q, s];

    });

  }, []);

  // ================= PLAY NEXT =================

  const playNext = useCallback((s) => {

    if (!s?.id) return;

    if (!queue.length) {

      setQueue([s]);
      setIdx(0);

      return;

    }

    setQueue((q) => [

      ...q.slice(0, idx + 1),

      s,

      ...q.slice(idx + 1)

    ]);

  }, [queue, idx]);

  // ================= REMOVE FROM QUEUE =================

  const removeFromQueue = useCallback((i) => {

    if (i === idx) return;

    setQueue((q) => q.filter((_, k) => k !== i));

    if (i < idx) {
      setIdx((current) => current - 1);
    }

  }, [idx]);

  // ================= MEDIA SESSION =================

  useEffect(() => {

    if (!('mediaSession' in navigator)) return;

    const m = navigator.mediaSession;

    m.setActionHandler('play', () => {

      audio.play().catch(() => {});

    });

    m.setActionHandler('pause', () => {

      audio.pause();

    });

    m.setActionHandler('nexttrack', () => {
      nextRef.current?.();
    });

    m.setActionHandler('previoustrack', prev);

    m.setActionHandler('seekto', (details) => {

      if (details.seekTime != null) {
        seek(details.seekTime);
      }

    });

    return () => {

      m.setActionHandler('play', null);
      m.setActionHandler('pause', null);
      m.setActionHandler('nexttrack', null);
      m.setActionHandler('previoustrack', null);
      m.setActionHandler('seekto', null);

    };

  }, [audio, prev, seek]);

  // ================= CLEANUP =================

  useEffect(() => {

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };

  }, [audio]);

  // ================= PROVIDER =================

  return (

    <Ctx.Provider value={{

      queue,
      idx,
      song,

      playing,
      time,
      dur,
      volume,

      shuffle,
      repeat,
      showQueue,

      setVolume,
      setIdx,
      setShowQueue,

      playList,
      addToQueue,
      playNext,
      removeFromQueue,

      toggle,
      next: () => next(false),
      prev,
      seek,

      toggleShuffle: () => setShuffle((s) => !s),

      cycleRepeat: () =>
        setRepeat((r) =>
          r === 'off' ? 'all' :
          r === 'all' ? 'one' : 'off'
        )

    }}>

      {children}

    </Ctx.Provider>

  );

}