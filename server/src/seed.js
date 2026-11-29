// Vybe Music Seeder - Hindi, English, Punjabi, Haryanvi

import 'dotenv/config';
import dns from 'node:dns';

import {
  connect,
  disconnect,
  Artist,
  Album,
  Song
} from './db.js';

dns.setServers(['8.8.8.8', '8.8.4.4']);

const HOST = process.env.AUDIUS_HOST || 'https://api.audius.co';
const APP = 'vybe';

const CATEGORIES = [
  {
    name: 'Hindi',
    searches: [
      'Hindi songs',
      'Bollywood songs',
      'Hindi romantic',
      'Hindi pop',
      'Indian music'
    ]
  },
  {
    name: 'English',
    searches: [
      'English pop',
      'Global hits',
      'Pop hits',
      'English romantic',
      'International music'
    ]
  },
  {
    name: 'Punjabi',
    searches: [
      'Punjabi songs',
      'Punjabi music',
      'Punjabi pop',
      'Punjabi romantic',
      'Punjabi hits'
    ]
  },
  {
    name: 'Haryanvi',
    searches: [
      'Haryanvi songs',
      'Haryanvi music',
      'Haryanvi folk',
      'Haryana music'
    ]
  },
  {
    name: 'Trending',
    searches: [
      'Trending music',
      'Popular songs',
      'Viral music'
    ]
  },
  {
    name: 'Chill',
    searches: [
      'Lo-Fi',
      'Chill music',
      'Relaxing music'
    ]
  }
];

const art = (o) =>
  o?.['480x480'] ||
  o?.['1000x1000'] ||
  o?.['150x150'] ||
  null;


// ================= AUDIUS API =================

async function audius(path) {
  const separator = path.includes('?') ? '&' : '?';

  const url = `${HOST}/v1${path}${separator}app_name=${APP}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Audius API Error: ${response.status}`);
  }

  const result = await response.json();

  return result.data || [];
}


// ================= TRACK SAVING =================

let order = 0;

function trackOps(tracks, album = null, category = null) {
  const artists = [];
  const songs = [];

  for (const t of tracks) {
    if (!t?.id || !t.user || t.is_streamable === false) {
      continue;
    }

    const image = art(t.user.profile_picture);

    artists.push({
      updateOne: {
        filter: { _id: t.user.id },

        update: {
          $set: {
            name: t.user.name,
            ...(image ? { image } : {})
          }
        },

        upsert: true
      }
    });

    songs.push({
      updateOne: {
        filter: { _id: t.id },

        update: {
          $set: {
            title: t.title,
            artist_id: t.user.id,
            artist: t.user.name,

            cover: art(t.artwork),

            duration: t.duration || 0,

            // Store our music category here
            genre: category || t.genre || null,

            stream_url:
              `${HOST}/v1/tracks/${t.id}/stream?app_name=${APP}`,

            ...(album
              ? {
                  album_id: album.id,
                  album: album.title
                }
              : {})
          },

          $setOnInsert: {
            plays: 0,
            order: ++order
          }
        },

        upsert: true
      }
    });
  }

  return { artists, songs };
}


async function save(tracks, album = null, category = null) {
  const { artists, songs } = trackOps(
    tracks,
    album,
    category
  );

  if (artists.length) {
    await Artist.bulkWrite(artists, { ordered: false });
  }

  if (songs.length) {
    await Song.bulkWrite(songs, { ordered: false });
  }

  return songs.length;
}


// ================= MAIN SEED =================

async function run() {
  try {
    await connect();

    console.log('\n🎵 VYBE MUSIC SEED STARTED\n');

    // Optional: remove old music catalogue
    if (process.env.RESET_CATALOG === 'true') {
      console.log('Removing old music catalogue...');

      await Promise.all([
        Song.deleteMany({}),
        Artist.deleteMany({}),
        Album.deleteMany({})
      ]);
    }

    order =
      (await Song.findOne()
        .sort({ order: -1 })
        .select('order')
        .lean())?.order || 0;

    let albumOrder =
      (await Album.findOne()
        .sort({ order: -1 })
        .select('order')
        .lean())?.order || 0;


    // ================= LANGUAGE SEARCH =================

    for (const category of CATEGORIES) {
      console.log(`\nSearching ${category.name} songs...`);

      for (const query of category.searches) {
        try {
          const tracks = await audius(
            `/tracks/search?query=${encodeURIComponent(query)}&sort_method=popular&limit=30`
          );

          const saved = await save(
            tracks,
            null,
            category.name
          );

          console.log(
            `  ${query}: ${tracks.length} found, ${saved} processed`
          );

        } catch (error) {
          console.warn(
            `  ${query} skipped: ${error.message}`
          );
        }
      }
    }


    // ================= TRENDING ALBUMS =================

    console.log('\nFetching trending playlists...');

    try {
      const playlists = await audius(
        '/playlists/trending?time=week&limit=15'
      );

      for (const playlist of playlists) {
        try {
          if (!playlist?.id || !playlist?.user) {
            continue;
          }

          const tracks = await audius(
            `/playlists/${playlist.id}/tracks`
          );

          if (!tracks.length) continue;

          const artistImage = art(
            playlist.user.profile_picture
          );

          await Artist.updateOne(
            { _id: playlist.user.id },

            {
              $set: {
                name: playlist.user.name,
                ...(artistImage ? { image: artistImage } : {})
              }
            },

            { upsert: true }
          );

          await Album.updateOne(
            { _id: playlist.id },

            {
              $setOnInsert: {
                title: playlist.playlist_name,
                artist_id: playlist.user.id,
                artist: playlist.user.name,

                cover:
                  art(playlist.artwork) ||
                  art(tracks[0].artwork),

                year: new Date(
                  playlist.created_at || Date.now()
                ).getFullYear(),

                order: ++albumOrder
              }
            },

            { upsert: true }
          );

          await save(tracks, {
            id: playlist.id,
            title: playlist.playlist_name
          });

        } catch (error) {
          console.warn('Playlist skipped:', error.message);
        }
      }

    } catch (error) {
      console.warn('Playlist fetching skipped:', error.message);
    }


    // ================= AUTO ALBUMS =================

    console.log('\nCreating artist albums...');

    const loose = await Song.aggregate([
      {
        $match: {
          album_id: null
        }
      },

      {
        $group: {
          _id: '$artist_id',
          n: { $sum: 1 },
          name: { $first: '$artist' },
          cover: { $first: '$cover' }
        }
      },

      {
        $match: {
          n: { $gte: 2 }
        }
      }
    ]);

    for (const artist of loose) {
      const id = `auto-${artist._id}`;

      const title = `${artist.name} Essentials`;

      await Album.updateOne(
        { _id: id },

        {
          $setOnInsert: {
            title,
            artist_id: artist._id,
            artist: artist.name,

            cover: artist.cover || null,

            year: new Date().getFullYear(),

            order: ++albumOrder
          }
        },

        { upsert: true }
      );

      await Song.updateMany(
        {
          artist_id: artist._id,
          album_id: null
        },

        {
          $set: {
            album_id: id,
            album: title
          }
        }
      );
    }


    // ================= FINAL COUNTS =================

    const [songs, artists, albums] = await Promise.all([
      Song.countDocuments(),
      Artist.countDocuments(),
      Album.countDocuments()
    ]);

    console.log('\n================================');
    console.log('       VYBE SEED COMPLETED');
    console.log('================================');

    console.log(`Songs:   ${songs}`);
    console.log(`Artists: ${artists}`);
    console.log(`Albums:  ${albums}`);

    console.log('================================\n');

    if (!songs) {
      console.log('No songs saved. Check Audius API and internet.');
    }

  } catch (error) {
    console.error('\nSEED ERROR:', error.message);

    process.exitCode = 1;

  } finally {
    await disconnect();
  }
}

run();