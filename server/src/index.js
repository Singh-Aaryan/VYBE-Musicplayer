import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import dns from 'node:dns';
import { Readable } from 'node:stream';

import {
  connect,
  Artist,
  Album,
  Song,
  User,
  Favorite,
  Recent,
  Playlist
} from './db.js';

// Google DNS configuration for MongoDB Atlas
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = express();
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

app.use(cors());
app.use(express.json());

/* ---------- helpers ---------- */

const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const sign = (u) =>
  jwt.sign(
    { id: String(u._id) },
    SECRET,
    { expiresIn: '30d' }
  );

const pub = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  created_at: u.created_at
});

const token = (req) =>
  (req.headers.authorization || '').replace('Bearer ', '');

const validId = (id) =>
  mongoose.isValidObjectId(id);

// Only songs having a valid audio stream
const AUDIO_ONLY_FILTER = {
  stream_url: {
    $exists: true,
    $nin: [null, '']
  }
};

const NO_STREAM = '-stream_url';

const songOut = (s) => ({
  id: s._id,
  title: s.title,
  cover: s.cover,
  duration: s.duration,
  genre: s.genre,
  plays: s.plays,

  artist_id: s.artist_id,
  album_id: s.album_id || null,

  artist: s.artist,
  album: s.album || null
});

async function songsByIds(ids) {
  const rows = await Song.find({
    _id: { $in: ids },
    ...AUDIO_ONLY_FILTER
  })
    .select(NO_STREAM)
    .lean();

  const map = new Map(
    rows.map((r) => [r._id, r])
  );

  return ids
    .map((id) => map.get(id))
    .filter(Boolean)
    .map(songOut);
}

async function countBy(field, ids) {
  const rows = await Song.aggregate([
    {
      $match: {
        [field]: { $in: ids },
        ...AUDIO_ONLY_FILTER
      }
    },
    {
      $group: {
        _id: `$${field}`,
        n: { $sum: 1 }
      }
    }
  ]);

  return Object.fromEntries(
    rows.map((r) => [r._id, r.n])
  );
}

async function albumsOut(list) {
  const c = await countBy(
    'album_id',
    list.map((a) => a._id)
  );

  return list
    .filter((a) => (c[a._id] || 0) > 0)
    .map((a) => ({
      id: a._id,
      title: a.title,
      artist_id: a.artist_id,
      artist: a.artist,
      cover: a.cover,
      year: a.year,
      track_count: c[a._id] || 0
    }));
}

async function artistsOut(list) {
  const c = await countBy(
    'artist_id',
    list.map((a) => a._id)
  );

  return list
    .filter((a) => (c[a._id] || 0) > 0)
    .map((a) => ({
      id: a._id,
      name: a.name,
      image: a.image || null,
      song_count: c[a._id] || 0
    }));
}

const genresOut = async (limit = 100) =>
  (
    await Song.aggregate([
      {
        $match: {
          genre: { $ne: null },
          ...AUDIO_ONLY_FILTER
        }
      },
      {
        $group: {
          _id: '$genre',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: limit }
    ])
  ).map((g) => ({
    genre: g._id,
    count: g.count
  }));

function auth(req, res, next) {
  try {
    req.user = jwt.verify(token(req), SECRET);
    next();
  } catch {
    res.status(401).json({
      error: 'Please log in'
    });
  }
}

function optAuth(req, _res, next) {
  try {
    req.user = jwt.verify(token(req), SECRET);
  } catch {
    // Guest user
  }

  next();
}

/* ---------- auth ---------- */

app.post('/api/auth/signup', wrap(async (req, res) => {
  const { name, email, password } = req.body || {};

  if (
    !name?.trim() ||
    !email?.includes('@') ||
    !password ||
    password.length < 6
  ) {
    return res.status(400).json({
      error: 'Enter a name, a valid email and a password of 6+ characters'
    });
  }

  const mail = email.toLowerCase().trim();

  if (await User.exists({ email: mail })) {
    return res.status(409).json({
      error: 'This email is already registered'
    });
  }

  const u = await User.create({
    name: name.trim(),
    email: mail,
    password_hash: await bcrypt.hash(password, 10)
  });

  res.status(201).json({
    token: sign(u),
    user: pub(u)
  });
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};

  const u = await User.findOne({
    email: (email || '').toLowerCase().trim()
  });

  if (
    !u ||
    !(await bcrypt.compare(password || '', u.password_hash))
  ) {
    return res.status(401).json({
      error: 'Wrong email or password'
    });
  }

  res.json({
    token: sign(u),
    user: pub(u)
  });
}));

app.get('/api/me', auth, wrap(async (req, res) => {
  const u = validId(req.user.id) &&
    await User.findById(req.user.id);

  if (!u) {
    return res.status(401).json({
      error: 'Please log in'
    });
  }

  const [favorites, playlists, plays] = await Promise.all([
    Favorite.countDocuments({ user_id: u._id }),
    Playlist.countDocuments({ user_id: u._id }),
    Recent.countDocuments({ user_id: u._id })
  ]);

  res.json({
    ...pub(u),
    favorites,
    playlists,
    plays
  });
}));

app.put('/api/me', auth, wrap(async (req, res) => {
  const name = (req.body?.name || '').trim();

  if (!name) {
    return res.status(400).json({
      error: 'Name cannot be empty'
    });
  }

  const u = await User.findByIdAndUpdate(
    req.user.id,
    { name },
    { new: true }
  );

  res.json(pub(u));
}));

/* ---------- songs ---------- */

app.get('/api/songs', wrap(async (req, res) => {
  const {
    genre,
    limit = 50,
    offset = 0
  } = req.query;

  const filter = {
    ...AUDIO_ONLY_FILTER,
    ...(genre ? { genre } : {})
  };

  const rows = await Song.find(filter)
    .select(NO_STREAM)
    .sort({ plays: -1, order: 1 })
    .skip(+offset)
    .limit(+limit)
    .lean();

  res.json(rows.map(songOut));
}));

app.get('/api/songs/:id', wrap(async (req, res) => {
  const s = await Song.findOne({
    _id: req.params.id,
    ...AUDIO_ONLY_FILTER
  })
    .select(NO_STREAM)
    .lean();

  if (!s) {
    return res.status(404).json({
      error: 'Song not found or audio unavailable'
    });
  }

  res.json(songOut(s));
}));

/* ---------- audio streaming ---------- */

app.get('/api/songs/:id/stream', wrap(async (req, res) => {
  const s = await Song.findOne({
    _id: req.params.id,
    ...AUDIO_ONLY_FILTER
  })
    .select('stream_url')
    .lean();

  if (!s?.stream_url) {
    return res.status(404).json({
      error: 'Audio stream not available'
    });
  }

  const ctrl = new AbortController();

  res.on('close', () => ctrl.abort());

  const headers = req.headers.range
    ? { Range: req.headers.range }
    : {};

  const up = await fetch(s.stream_url, {
    headers,
    redirect: 'follow',
    signal: ctrl.signal
  });

  if (!up.ok && up.status !== 206) {
    return res.sendStatus(502);
  }

  res.status(up.status);

  for (const h of [
    'content-type',
    'content-length',
    'content-range',
    'accept-ranges'
  ]) {
    const v = up.headers.get(h);

    if (v) {
      res.setHeader(h, v);
    }
  }

  if (!up.headers.get('accept-ranges')) {
    res.setHeader('Accept-Ranges', 'bytes');
  }

  if (!up.body) {
    return res.end();
  }

  Readable.fromWeb(up.body)
    .on('error', () => res.end())
    .pipe(res);
}));

const touchRecent = (userId, songId) =>
  Recent.updateOne(
    {
      user_id: userId,
      song_id: songId
    },
    {
      $set: {
        played_at: new Date()
      }
    },
    {
      upsert: true
    }
  );

app.post('/api/songs/:id/play', optAuth, wrap(async (req, res) => {
  const r = await Song.updateOne(
    {
      _id: req.params.id,
      ...AUDIO_ONLY_FILTER
    },
    {
      $inc: { plays: 1 }
    }
  );

  if (!r.matchedCount) {
    return res.sendStatus(404);
  }

  if (req.user && validId(req.user.id)) {
    await touchRecent(req.user.id, req.params.id);
  }

  res.json({ ok: true });
}));

/* ---------- albums / artists / genres ---------- */

app.get('/api/albums', wrap(async (_req, res) => {
  const albums = await Album.find()
    .sort({ order: 1 })
    .lean();

  res.json(await albumsOut(albums));
}));

app.get('/api/albums/:id', wrap(async (req, res) => {
  const a = await Album.findById(req.params.id).lean();

  if (!a) {
    return res.status(404).json({
      error: 'Album not found'
    });
  }

  const songs = await Song.find({
    album_id: a._id,
    ...AUDIO_ONLY_FILTER
  })
    .select(NO_STREAM)
    .sort({ order: 1 })
    .lean();

  const [out] = await albumsOut([a]);

  if (!out) {
    return res.status(404).json({
      error: 'No playable songs in this album'
    });
  }

  res.json({
    ...out,
    songs: songs.map(songOut)
  });
}));

app.get('/api/artists', wrap(async (_req, res) => {
  const out = await artistsOut(
    await Artist.find().lean()
  );

  res.json(
    out.sort(
      (x, y) =>
        y.song_count - x.song_count ||
        x.name.localeCompare(y.name)
    )
  );
}));

app.get('/api/artists/:id', wrap(async (req, res) => {
  const a = await Artist.findById(req.params.id).lean();

  if (!a) {
    return res.status(404).json({
      error: 'Artist not found'
    });
  }

  const [songs, albums, [out]] = await Promise.all([
    Song.find({
      artist_id: a._id,
      ...AUDIO_ONLY_FILTER
    })
      .select(NO_STREAM)
      .sort({ plays: -1, order: 1 })
      .lean(),

    Album.find({ artist_id: a._id })
      .sort({ order: 1 })
      .lean(),

    artistsOut([a])
  ]);

  if (!out) {
    return res.status(404).json({
      error: 'No playable songs for this artist'
    });
  }

  res.json({
    ...out,
    songs: songs.map(songOut),
    albums: await albumsOut(albums)
  });
}));

app.get('/api/genres', wrap(async (_req, res) => {
  res.json(await genresOut());
}));

/* ---------- home ---------- */

app.get('/api/home', wrap(async (_req, res) => {
  const [
    trending,
    newest,
    albums,
    artists,
    genres
  ] = await Promise.all([
    Song.find(AUDIO_ONLY_FILTER)
      .select(NO_STREAM)
      .sort({ plays: -1, order: 1 })
      .limit(20)
      .lean(),

    Song.find(AUDIO_ONLY_FILTER)
      .select(NO_STREAM)
      .sort({ order: -1 })
      .limit(20)
      .lean(),

    Album.find()
      .sort({ order: 1 })
      .limit(15)
      .lean(),

    Artist.find().lean(),

    genresOut(12)
  ]);

  const topArtists = (await artistsOut(artists))
    .sort((a, b) => b.song_count - a.song_count)
    .slice(0, 15);

  res.json({
    trending: trending.map(songOut),
    newest: newest.map(songOut),
    albums: await albumsOut(albums),
    artists: topArtists,
    genres
  });
}));

/* ---------- search ---------- */

app.get('/api/search', wrap(async (req, res) => {
  const q = (req.query.q || '').toString().trim();

  if (!q) {
    return res.json({
      songs: [],
      artists: [],
      albums: []
    });
  }

  const rx = new RegExp(
    q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    'i'
  );

  const [songs, artists, albums] = await Promise.all([
    Song.find({
      $and: [
        {
          $or: [
            { title: rx },
            { artist: rx },
            { album: rx }
          ]
        },
        AUDIO_ONLY_FILTER
      ]
    })
      .select(NO_STREAM)
      .sort({ plays: -1, order: 1 })
      .limit(25)
      .lean(),

    Artist.find({ name: rx })
      .limit(12)
      .lean(),

    Album.find({
      $or: [
        { title: rx },
        { artist: rx }
      ]
    })
      .limit(12)
      .lean()
  ]);

  res.json({
    songs: songs.map(songOut),
    artists: await artistsOut(artists),
    albums: await albumsOut(albums)
  });
}));

/* ---------- favorites ---------- */

app.get('/api/favorites', auth, wrap(async (req, res) => {
  const rows = await Favorite.find({
    user_id: req.user.id
  })
    .sort({ added_at: -1 })
    .lean();

  res.json(
    await songsByIds(
      rows.map((r) => r.song_id)
    )
  );
}));

app.post('/api/favorites/:songId', auth, wrap(async (req, res) => {
  if (!(await Song.exists({
    _id: req.params.songId,
    ...AUDIO_ONLY_FILTER
  }))) {
    return res.sendStatus(404);
  }

  await Favorite.updateOne(
    {
      user_id: req.user.id,
      song_id: req.params.songId
    },
    {
      $setOnInsert: {
        added_at: new Date()
      }
    },
    {
      upsert: true
    }
  );

  res.status(201).json({ ok: true });
}));

app.delete('/api/favorites/:songId', auth, wrap(async (req, res) => {
  await Favorite.deleteOne({
    user_id: req.user.id,
    song_id: req.params.songId
  });

  res.json({ ok: true });
}));

/* ---------- recently played ---------- */

app.get('/api/recent', auth, wrap(async (req, res) => {
  const rows = await Recent.find({
    user_id: req.user.id
  })
    .sort({ played_at: -1 })
    .limit(50)
    .lean();

  res.json(
    await songsByIds(
      rows.map((r) => r.song_id)
    )
  );
}));

app.post('/api/recent/:songId', auth, wrap(async (req, res) => {
  if (!(await Song.exists({
    _id: req.params.songId,
    ...AUDIO_ONLY_FILTER
  }))) {
    return res.sendStatus(404);
  }

  await touchRecent(
    req.user.id,
    req.params.songId
  );

  res.status(201).json({ ok: true });
}));

/* ---------- playlists ---------- */

async function mine(req, res) {
  const p = validId(req.params.id) &&
    await Playlist.findOne({
      _id: req.params.id,
      user_id: req.user.id
    });

  if (!p) {
    res.status(404).json({
      error: 'Playlist not found'
    });
  }

  return p;
}

app.get('/api/playlists', auth, wrap(async (req, res) => {
  const lists = await Playlist.find({
    user_id: req.user.id
  })
    .sort({ _id: -1 })
    .lean();

  const allIds = lists.flatMap((p) => p.songs);

  const playableSongs = await Song.find({
    _id: { $in: allIds },
    ...AUDIO_ONLY_FILTER
  })
    .select('_id cover')
    .lean();

  const covers = new Map(
    playableSongs.map((s) => [s._id, s.cover])
  );

  const playableIds = new Set(
    playableSongs.map((s) => s._id)
  );

  res.json(
    lists.map((p) => ({
      id: String(p._id),
      name: p.name,
      created_at: p.created_at,

      track_count: p.songs.filter(
        (id) => playableIds.has(id)
      ).length,

      cover:
        p.songs
          .slice(0, 4)
          .map((id) => covers.get(id))
          .find(Boolean) || null
    }))
  );
}));

app.post('/api/playlists', auth, wrap(async (req, res) => {
  const name = (req.body?.name || '').trim();

  if (!name) {
    return res.status(400).json({
      error: 'Give the playlist a name'
    });
  }

  const p = await Playlist.create({
    user_id: req.user.id,
    name
  });

  res.status(201).json({
    id: String(p._id),
    name: p.name
  });
}));

app.get('/api/playlists/:id', auth, wrap(async (req, res) => {
  const p = await mine(req, res);

  if (!p) return;

  res.json({
    id: String(p._id),
    name: p.name,
    songs: await songsByIds(p.songs)
  });
}));

app.put('/api/playlists/:id', auth, wrap(async (req, res) => {
  const p = await mine(req, res);

  if (!p) return;

  const name = (req.body?.name || '').trim();

  if (!name) {
    return res.status(400).json({
      error: 'Give the playlist a name'
    });
  }

  await Playlist.updateOne(
    { _id: p._id },
    { name }
  );

  res.json({
    id: String(p._id),
    name
  });
}));

app.delete('/api/playlists/:id', auth, wrap(async (req, res) => {
  const p = await mine(req, res);

  if (!p) return;

  await Playlist.deleteOne({
    _id: p._id
  });

  res.json({ ok: true });
}));

app.post('/api/playlists/:id/songs', auth, wrap(async (req, res) => {
  const p = await mine(req, res);

  if (!p) return;

  const { songId } = req.body || {};

  if (!(await Song.exists({
    _id: songId,
    ...AUDIO_ONLY_FILTER
  }))) {
    return res.status(404).json({
      error: 'Song not found or audio unavailable'
    });
  }

  await Playlist.updateOne(
    { _id: p._id },
    {
      $addToSet: {
        songs: songId
      }
    }
  );

  res.status(201).json({ ok: true });
}));

app.delete('/api/playlists/:id/songs/:songId', auth, wrap(async (req, res) => {
  const p = await mine(req, res);

  if (!p) return;

  await Playlist.updateOne(
    { _id: p._id },
    {
      $pull: {
        songs: req.params.songId
      }
    }
  );

  res.json({ ok: true });
}));

/* ---------- errors + start ---------- */

app.use((err, _req, res, _next) => {
  console.error(err);

  if (!res.headersSent) {
    res.status(500).json({
      error: 'Something went wrong'
    });
  }
});

const PORT = process.env.PORT || 3001;

connect()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API running on http://localhost:${PORT}`);
    });
  })
  .catch((e) => {
    console.error(`\nCould not start: ${e.message}\n`);
    process.exit(1);
  });