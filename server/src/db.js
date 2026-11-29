import 'dotenv/config';
import mongoose from 'mongoose';
import dns from 'node:dns';

dns.setServers(['8.8.8.8', '8.8.4.4']);

const { Schema, model } = mongoose;
const opts = { versionKey: false };
const ObjId = Schema.Types.ObjectId;

// ================= DATABASE CONNECTION =================

export async function connect() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('USERNAME:PASSWORD')) {
    throw new Error('MONGODB_URI is not set in server/.env');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000
  });

  console.log(`MongoDB connected (db: ${mongoose.connection.name})`);
}

export const disconnect = () => mongoose.disconnect();


// ================= ARTISTS =================

export const Artist = model('Artist', new Schema({
  _id: String,

  name: {
    type: String,
    required: true,
    index: true
  },

  image: String

}, opts));


// ================= ALBUMS =================

export const Album = model('Album', new Schema({
  _id: String,
  title: String,
  artist_id: {
    type: String,
    index: true
  },
  artist: String,
  cover: String,
  year: Number,
  order: {
    type: Number,
    index: true
  }

}, opts));


// ================= SONGS =================

export const Song = model('Song', new Schema({
  _id: String,

  title: {
    type: String,
    index: true
  },

  artist_id: {
    type: String,
    index: true
  },

  artist: String,

  album_id: {
    type: String,
    index: true
  },

  album: String,

  cover: String,
  duration: Number,

  genre: {
    type: String,
    index: true
  },

  // Audius playback
  stream_url: {
    type: String,
    default: null
  },

  // YouTube playback
  youtubeId: {
    type: String,
    default: null
  },

  plays: {
    type: Number,
    default: 0
  },

  order: {
    type: Number,
    index: true
  }

}, opts).index({ plays: -1, order: 1 }));


// ================= USERS =================

export const User = model('User', new Schema({
  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  password_hash: {
    type: String,
    required: true
  },

  created_at: {
    type: Date,
    default: Date.now
  }

}, opts));


// ================= FAVORITES =================

export const Favorite = model('Favorite', new Schema({
  user_id: {
    type: ObjId,
    required: true
  },

  song_id: {
    type: String,
    required: true
  },

  added_at: {
    type: Date,
    default: Date.now
  }

}, opts).index(
  { user_id: 1, song_id: 1 },
  { unique: true }
));


// ================= RECENTLY PLAYED =================

export const Recent = model('Recent', new Schema({
  user_id: {
    type: ObjId,
    required: true
  },

  song_id: {
    type: String,
    required: true
  },

  played_at: {
    type: Date,
    default: Date.now
  }

}, opts)
  .index(
    { user_id: 1, song_id: 1 },
    { unique: true }
  )
  .index({ user_id: 1, played_at: -1 })
);


// ================= PLAYLISTS =================

export const Playlist = model('Playlist', new Schema({
  user_id: {
    type: ObjId,
    required: true,
    index: true
  },

  name: {
    type: String,
    required: true
  },

  songs: {
    type: [String],
    default: []
  },

  created_at: {
    type: Date,
    default: Date.now
  }

}, opts));