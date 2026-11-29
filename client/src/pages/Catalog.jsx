import { Link, useParams } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../AuthContext.jsx';
import { usePlayer } from '../PlayerContext.jsx';
import {
  AlbumCard, ArtistCard, Cover, Empty, Hero, PlayButtons, Section, Shelf, SongList, fmt, useFetch,
} from '../ui.jsx';

const Loading = () => <div className="page"><div className="skeleton hero-skel" /></div>;
const Missing = ({ what }) => <div className="page"><Empty title={`${what} not found`} hint="It may have been removed." /></div>;
const total = (songs) => {
  const m = Math.round(songs.reduce((a, s) => a + (s.duration || 0), 0) / 60);
  return `${songs.length} songs, ${m} min`;
};

export function Artists() {
  const [list] = useFetch('/artists');
  return (
    <div className="page">
      <h1 className="page-title">Artists</h1>
      {list && !list.length && <Empty title="No artists yet" hint="Run npm run seed first." />}
      <div className="grid">{list?.map((a) => <ArtistCard key={a.id} artist={a} />)}</div>
    </div>
  );
}

export function ArtistDetail() {
  const { id } = useParams();
  const [a, , err] = useFetch(`/artists/${id}`);
  if (err) return <Missing what="Artist" />;
  if (!a) return <Loading />;
  return (
    <div className="page">
      <Hero cover={a.image} round title={a.name} sub={`${a.song_count} songs`}><PlayButtons songs={a.songs} /></Hero>
      <Section title="Top Songs"><SongList songs={a.songs.slice(0, 10)} /></Section>
      {a.albums.length > 0 && <Section title="Albums"><Shelf>{a.albums.map((al) => <AlbumCard key={al.id} album={al} />)}</Shelf></Section>}
    </div>
  );
}

export function Albums() {
  const [list] = useFetch('/albums');
  return (
    <div className="page">
      <h1 className="page-title">Albums</h1>
      {list && !list.length && <Empty title="No albums yet" hint="Run npm run seed first." />}
      <div className="grid">{list?.map((a) => <AlbumCard key={a.id} album={a} />)}</div>
    </div>
  );
}

export function AlbumDetail() {
  const { id } = useParams();
  const [a, , err] = useFetch(`/albums/${id}`);
  if (err) return <Missing what="Album" />;
  if (!a) return <Loading />;
  return (
    <div className="page">
      <Hero cover={a.cover} title={a.title}
        sub={<><Link to={`/artist/${a.artist_id}`}>{a.artist}</Link> · {a.year} · {total(a.songs)}</>}>
        <PlayButtons songs={a.songs} />
      </Hero>
      <SongList songs={a.songs} showAlbum={false} />
    </div>
  );
}

export function SongDetail() {
  const { id } = useParams();
  const [s, , err] = useFetch(`/songs/${id}`);
  const [more] = useFetch(s ? `/artists/${s.artist_id}` : '/genres');
  const { playList } = usePlayer();
  const { favs, toggleFav } = useAuth();
  if (err) return <Missing what="Song" />;
  if (!s) return <Loading />;
  const liked = favs.has(s.id);
  const others = more?.songs?.filter((x) => x.id !== s.id) || [];

  return (
    <div className="page">
      <Hero cover={s.cover} title={s.title}
        sub={<><Link to={`/artist/${s.artist_id}`}>{s.artist}</Link>{s.album && <> · <Link to={`/album/${s.album_id}`}>{s.album}</Link></>}</>}>
        <button className="btn primary" onClick={() => playList([s, ...others], 0)}>Play</button>
        <button className={`btn ${liked ? 'on' : ''}`} onClick={() => toggleFav(s.id)}>
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} /> {liked ? 'Favorited' : 'Favorite'}
        </button>
      </Hero>
      <dl className="facts">
        <div><dt>Genre</dt><dd>{s.genre || 'Unknown'}</dd></div>
        <div><dt>Length</dt><dd>{fmt(s.duration)}</dd></div>
        <div><dt>Plays</dt><dd>{s.plays}</dd></div>
      </dl>
      {others.length > 0 && <Section title={`More from ${s.artist}`}><SongList songs={others.slice(0, 8)} /></Section>}
    </div>
  );
}
