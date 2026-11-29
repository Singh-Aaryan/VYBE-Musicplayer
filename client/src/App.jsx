import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './AuthContext.jsx';
import { Player, QueuePanel, Sidebar, TabBar } from './Chrome.jsx';
import Home from './pages/Home.jsx';
import { Browse, SearchPage } from './pages/Browse.jsx';
import { Artists, ArtistDetail, Albums, AlbumDetail, SongDetail } from './pages/Catalog.jsx';
import { Recent, Favorites, Playlists, PlaylistDetail, LibraryMenu } from './pages/Library.jsx';
import { Profile, Login } from './pages/Account.jsx';

function Private({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { document.querySelector('.main')?.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/browse/:genre" element={<Browse />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/artists" element={<Artists />} />
          <Route path="/artist/:id" element={<ArtistDetail />} />
          <Route path="/albums" element={<Albums />} />
          <Route path="/album/:id" element={<AlbumDetail />} />
          <Route path="/song/:id" element={<SongDetail />} />
          <Route path="/library" element={<LibraryMenu />} />
          <Route path="/recent" element={<Private><Recent /></Private>} />
          <Route path="/favorites" element={<Private><Favorites /></Private>} />
          <Route path="/playlists" element={<Private><Playlists /></Private>} />
          <Route path="/playlists/:id" element={<Private><PlaylistDetail /></Private>} />
          <Route path="/profile" element={<Private><Profile /></Private>} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <QueuePanel />
      <Player />
      <TabBar />
    </div>
  );
}
