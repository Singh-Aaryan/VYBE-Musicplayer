import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../api.js';
import { AlbumCard, ArtistCard, Empty, PlayButtons, Section, Shelf, SongList, useFetch } from '../ui.jsx';

const HUES = [350, 20, 45, 150, 190, 215, 255, 285, 320, 5, 170, 235];

export function Browse() {
  const { genre } = useParams();
  const [genres] = useFetch('/genres');
  const [songs] = useFetch(genre ? `/songs?genre=${encodeURIComponent(genre)}&limit=100` : '/songs?limit=0');

  if (genre) {
    return (
      <div className="page">
        <Link to="/browse" className="back">Browse</Link>
        <h1 className="page-title">{genre}</h1>
        {songs && <div className="hero-actions pad-b"><PlayButtons songs={songs} /></div>}
        {songs && (songs.length ? <SongList songs={songs} /> : <Empty title="Nothing here yet" />)}
      </div>
    );
  }
  return (
    <div className="page">
      <h1 className="page-title">Browse</h1>
      {genres && !genres.length && <Empty title="No genres yet" hint="Run npm run seed first." />}
      <div className="genre-grid">
        {genres?.map((g, i) => (
          <Link key={g.genre} to={`/browse/${encodeURIComponent(g.genre)}`} className="genre-tile"
            style={{ '--h': HUES[i % HUES.length] }}>
            <span>{g.genre}</span><small>{g.count} songs</small>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function SearchPage() {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);

  useEffect(() => {
    if (!q.trim()) return setRes(null);
    const t = setTimeout(() => api.get(`/search?q=${encodeURIComponent(q)}`).then(setRes).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q]);

  const none = res && !res.songs.length && !res.artists.length && !res.albums.length;
  return (
    <div className="page">
      <h1 className="page-title">Search</h1>
      <div className="search-box">
        <Search size={18} />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Songs, artists, albums" />
      </div>
      {!res && !q && <Empty title="Find your music" hint="Search by song title, artist or album." />}
      {none && <Empty title={`No results for "${q}"`} hint="Check the spelling or try a different word." />}
      {res?.artists.length > 0 && <Section title="Artists"><Shelf>{res.artists.map((a) => <ArtistCard key={a.id} artist={a} />)}</Shelf></Section>}
      {res?.albums.length > 0 && <Section title="Albums"><Shelf>{res.albums.map((a) => <AlbumCard key={a.id} album={a} />)}</Shelf></Section>}
      {res?.songs.length > 0 && <Section title="Songs"><SongList songs={res.songs} /></Section>}
    </div>
  );
}
