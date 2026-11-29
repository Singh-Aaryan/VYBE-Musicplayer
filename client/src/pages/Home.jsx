import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { useAuth } from '../AuthContext.jsx';
import { usePlayer } from '../PlayerContext.jsx';
import { AlbumCard, ArtistCard, Cover, Empty, Section, Shelf, SongCard, useFetch } from '../ui.jsx';

export default function Home() {
  const [d] = useFetch('/home');
  const { user } = useAuth();
  const [recent] = useFetch(user ? '/recent' : '/home');
  const { playList } = usePlayer();

  if (!d) return <div className="page"><div className="skeleton hero-skel" /></div>;
  if (!d.trending.length)
    return <div className="page"><Empty title="No songs yet" hint="Run npm run seed in the project folder, then refresh." /></div>;

  const top = d.trending[0];
  const rec = user && Array.isArray(recent) ? recent.slice(0, 12) : [];

  return (
    <div className="page">
      <h1 className="page-title">{user ? `Hi, ${user.name.split(' ')[0]}` : 'Home'}</h1>

      <div className="feature" style={{ '--bg': top.cover ? `url(${top.cover})` : 'none' }}>
        <div className="feature-body">
          <span className="t2">Top this week</span>
          <h2>{top.title}</h2>
          <p>{top.artist}</p>
          <button className="btn primary" onClick={() => playList(d.trending, 0)}>
            <Play size={18} fill="currentColor" /> Play
          </button>
        </div>
        <Cover src={top.cover} className="feature-art" />
      </div>

      {rec.length > 0 && (
        <Section title="Recently Played" to="/recent">
          <Shelf>{rec.map((s, i) => <SongCard key={s.id} song={s} songs={rec} index={i} />)}</Shelf>
        </Section>
      )}
      <Section title="Trending Songs">
        <Shelf>{d.trending.map((s, i) => <SongCard key={s.id} song={s} songs={d.trending} index={i} />)}</Shelf>
      </Section>
      <Section title="Albums" to="/albums">
        <Shelf>{d.albums.map((a) => <AlbumCard key={a.id} album={a} />)}</Shelf>
      </Section>
      <Section title="Artists" to="/artists">
        <Shelf>{d.artists.map((a) => <ArtistCard key={a.id} artist={a} />)}</Shelf>
      </Section>
      <Section title="New Additions">
        <Shelf>{d.newest.map((s, i) => <SongCard key={s.id} song={s} songs={d.newest} index={i} />)}</Shelf>
      </Section>
      <Section title="Browse by genre" to="/browse">
        <div className="chips">
          {d.genres.map((g) => <Link key={g.genre} to={`/browse/${encodeURIComponent(g.genre)}`} className="chip">{g.genre}</Link>)}
        </div>
      </Section>
    </div>
  );
}
