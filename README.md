# VYBE

React + Vite frontend, Node + Express + MongoDB Atlas backend, JWT auth (bcrypt), real songs from the Audius API.

## Run

Needs Node 18+ and a MongoDB Atlas cluster. Put your connection string in `server/.env` as `MONGODB_URI` first.

```bash
npm run install:all     # installs root, server and client
npm run seed            # downloads real tracks/artists/albums into MongoDB (needs internet)
npm run dev             # API on :3001, web on :5173
```

Open http://localhost:5173, sign up, play songs.

## Notes
- Audio is streamed through `GET /api/songs/:id/stream` (Range requests supported, so seeking works).
- Change `JWT_SECRET` in `server/.env` before deploying.
- Songs come from Audius (free, artist-uploaded). To use your own songs, insert documents into the `songs` collection with a `stream_url` pointing at your S3/R2 files.
- Re-run `npm run seed` any time to add more songs.
- Database is MongoDB (collections: artists, albums, songs, users, favorites, recents, playlists). Models are in `server/src/db.js`.

## API
POST /api/auth/signup, /api/auth/login · GET/PUT /api/me
GET /api/songs, /api/songs/:id, /api/songs/:id/stream · POST /api/songs/:id/play
GET /api/albums(/:id), /api/artists(/:id), /api/genres, /api/home, /api/search?q=
GET/POST/DELETE /api/favorites(/:songId) · GET/POST /api/recent(/:songId)
GET/POST /api/playlists · GET/PUT/DELETE /api/playlists/:id · POST /api/playlists/:id/songs · DELETE /api/playlists/:id/songs/:songId

# 🎧 VYBE – Music Player

A modern music streaming web application built using React, Node.js, Express.js and MongoDB.

## 🌐 Live Demo

**[Visit VYBE Music Player](https://vybe-musicplayer.vercel.app/)**

## 🛠️ Tech Stack

- React.js
- Vite
- Node.js
- Express.js
- MongoDB Atlas
- JWT Authentication
- CSS

## 🚀 Features

- Music streaming
- User authentication
- Favorites
- Playlists
- Recently played songs
- Responsive interface
