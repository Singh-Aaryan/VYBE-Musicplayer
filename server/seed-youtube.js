import 'dotenv/config';
import mongoose from 'mongoose';
import { connect, disconnect, Song, Artist } from './src/db.js';

const songs = [
  {
    _id: 'yt_never_fold',
    title: 'NEVER FOLD',
    artist: 'Sidhu Moose Wala',
    artist_id: 'yt_sidhu_moose_wala',
    youtubeId: '-CJ3_0vyzNs',
    genre: 'Punjabi'
  },
  {
    _id: 'yt_legend',
    title: 'Legend',
    artist: 'Sidhu Moose Wala',
    artist_id: 'yt_sidhu_moose_wala',
    youtubeId: 'YZAFd9o3RYQ',
    genre: 'Punjabi'
  },
  {
    _id: 'yt_brown_rang',
    title: 'Brown Rang',
    artist: 'Yo Yo Honey Singh',
    artist_id: 'yt_honey_singh',
    youtubeId: 'MfY9YO3u7GM',
    genre: 'Punjabi'
  },
  {
    _id: 'yt_one_bottle_down',
    title: 'One Bottle Down',
    artist: 'Yo Yo Honey Singh',
    artist_id: 'yt_honey_singh',
    youtubeId: 'TwFBtV13KQQ',
    genre: 'Punjabi'
  },
  {
    _id: 'yt_dope_shope',
    title: 'Dope Shope',
    artist: 'Yo Yo Honey Singh',
    artist_id: 'yt_honey_singh',
    youtubeId: 'NrXdauEv9HY',
    genre: 'Punjabi'
  },
  {
    _id: 'yt_blinding_lights',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    artist_id: 'yt_the_weeknd',
    youtubeId: '4NRXx6U8ABQ',
    genre: 'English'
  },
  {
    _id: 'yt_sao_paulo',
    title: 'São Paulo',
    artist: 'The Weeknd, Anitta',
    artist_id: 'yt_the_weeknd',
    youtubeId: '2kjolTLZ_Mg',
    genre: 'English'
  },
  {
    _id: 'yt_starboy',
    title: 'Starboy',
    artist: 'The Weeknd, Daft Punk',
    artist_id: 'yt_the_weeknd',
    youtubeId: 'Rif-RTvmmss',
    genre: 'English'
  }
];

async function seedYouTubeSongs() {
  try {
    await connect();

    // Add artists without duplicating existing records
    const artists = [
      {
        _id: 'yt_sidhu_moose_wala',
        name: 'Sidhu Moose Wala'
      },
      {
        _id: 'yt_honey_singh',
        name: 'Yo Yo Honey Singh'
      },
      {
        _id: 'yt_the_weeknd',
        name: 'The Weeknd'
      }
    ];

    for (const artist of artists) {
      await Artist.updateOne(
        { _id: artist._id },
        { $setOnInsert: artist },
        { upsert: true }
      );
    }

    // Insert or update YouTube songs
    for (const song of songs) {
      await Song.updateOne(
        { _id: song._id },
        {
          $set: {
            ...song,
            stream_url: null
          }
        },
        { upsert: true }
      );

      console.log(`Added: ${song.title}`);
    }

    console.log('\nYouTube songs successfully added to MongoDB!');
  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    await disconnect();
  }
}

seedYouTubeSongs();