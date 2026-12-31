import React, { useState, useCallback } from 'react';
import { PlayerProvider, usePlayer } from './store/playerContext';
import { LibraryProvider } from './store/libraryContext';
import { AppearanceProvider, useAppearance } from './store/appearanceContext';
import { Sidebar, NavView } from './components/Sidebar/Sidebar';
import { RightPanel } from './components/RightPanel/RightPanel';
import { BottomNav } from './components/BottomNav/BottomNav';
import { MusicPlayer } from './components/MusicPlayer/MusicPlayer';
import { FullscreenPlayer } from './components/FullscreenPlayer/FullscreenPlayer';
import { LyricsView } from './components/Lyrics/LyricsView';
import { QueueDrawer } from './components/Queue/QueueDrawer';
import { YouTubeEmbedPlayer, VideoSlotRect } from './components/YouTubePlayer/YouTubeEmbedPlayer';
import { YouTubeQuotaBanner } from './components/YouTubeQuotaBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ToastContainer, ToastMessage } from './components/NotificationToast/Toast';
import { AddToPlaylistModal } from './components/PlaylistModal/AddToPlaylistModal';
import { CreatePlaylistModal } from './components/PlaylistModal/CreatePlaylistModal';

// Pages
import { HomePage } from './pages/Home/HomePage';
import { SearchPage } from './pages/Search/SearchPage';
import { LibraryPage } from './pages/Library/LibraryPage';
import { DownloadsPage } from './pages/Downloads/DownloadsPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { AlbumPage } from './pages/Album/AlbumPage';
import { ArtistPage } from './pages/Artist/ArtistPage';
import { PlaylistPage } from './pages/Playlist/PlaylistPage';
import { Song } from './types';

const MainAppContent: React.FC = () => {
  const { currentSong } = usePlayer();
  const { settings: bgSettings, activePreset, activeGradient } = useAppearance();
  const [currentView, setCurrentView] = useState<NavView>('home');
  const [viewParam, setViewParam] = useState<string | undefined>(undefined);
  const [quickSearchSeed, setQuickSearchSeed] = useState<{ q: string; nonce: number } | null>(null);

  // Modals & Toasts
  const [selectedSongForPlaylist, setSelectedSongForPlaylist] = useState<Song | null>(null);
  const [isAddToPlaylistOpen, setIsAddToPlaylistOpen] = useState(false);
  const [isCreatePlaylistOpen, setIsCreatePlaylistOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [videoSlotRect, setVideoSlotRect] = useState<VideoSlotRect | null>(null);

  const handleVideoSlotChange = useCallback((rect: VideoSlotRect | null) => {
    setVideoSlotRect((prev) => {
      if (!rect && !prev) return prev;
      if (
        prev &&
        rect &&
        Math.abs(prev.top - rect.top) < 0.5 &&
        Math.abs(prev.left - rect.left) < 0.5 &&
        Math.abs(prev.width - rect.width) < 0.5 &&
        Math.abs(prev.height - rect.height) < 0.5
      ) {
        return prev;
      }
      return rect;
    });
  }, []);

  const handleNavigate = (view: NavView, param?: string) => {
    setCurrentView(view);
    setViewParam(param);
  };

  const handleQuickSearch = (query: string) => {
    setQuickSearchSeed({ q: query, nonce: Date.now() });
    setCurrentView('search');
    setViewParam(undefined);
  };

  const showToast = (title: string, description?: string, type: 'success' | 'error' | 'info' = 'success') => {
    const newToast: ToastMessage = {
      id: `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type,
      title,
      description,
    };
    setToasts((prev) => [...prev, newToast]);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleOpenAddToPlaylist = (song: Song) => {
    setSelectedSongForPlaylist(song);
    setIsAddToPlaylistOpen(true);
  };

  const hasActivePlayer = !!currentSong;

  const activeArtworkUrl = currentSong?.album?.artwork || activePreset.src;
  const backgroundImageSrc =
    bgSettings.mode === 'custom' && bgSettings.customImageUrl
      ? bgSettings.customImageUrl
      : bgSettings.mode === 'artwork'
      ? activeArtworkUrl
      : bgSettings.mode === 'preset'
      ? activePreset.src
      : null;

  const effectiveBlur =
    bgSettings.mode === 'artwork' ? Math.max(bgSettings.blur, 18) : bgSettings.blur;
  const backdropScale = 1 + Math.max(0.01, effectiveBlur * 0.005);

  return (
    <div
      className="relative h-screen w-screen overflow-hidden flex items-center justify-center md:p-4 lg:p-6 bg-[#16262e]"
      style={
        bgSettings.mode === 'gradient'
          ? { backgroundColor: activeGradient.baseColor }
          : undefined
      }
    >
      {/* Dynamic Full-Bleed Customizable Backdrop */}
      {bgSettings.mode === 'gradient' ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none select-none z-0 transition-all duration-500"
          style={{
            background: activeGradient.css,
            filter: `blur(${bgSettings.blur}px) brightness(${bgSettings.brightness}%)`,
            transform: `scale(${1 + bgSettings.blur * 0.004})`,
          }}
        />
      ) : (
        <img
          src={backgroundImageSrc || activePreset.src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={(e) => {
            if (e.currentTarget.src !== activePreset.src) {
              e.currentTarget.src = activePreset.src;
            }
          }}
          className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 transition-all duration-500"
          style={{
            filter: `blur(${effectiveBlur}px) brightness(${bgSettings.brightness}%)`,
            transform: `scale(${backdropScale})`,
          }}
        />
      )}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(to bottom, rgba(10, 18, 26, 0.55), rgba(6, 12, 18, 0.65), rgba(4, 9, 14, 0.85))',
          opacity: bgSettings.dim / 100,
        }}
      />

      {/* Offline Connectivity Notification */}
      <OfflineIndicator />

      {/* Floating Apple Frosted-Glass Spatial Window */}
      <div className="relative z-10 flex w-full h-full max-w-[1440px] md:rounded-[28px] overflow-hidden apple-glass-window">
        {/* Left Glass Sidebar */}
        <Sidebar
          currentView={currentView}
          activePlaylistId={currentView === 'playlist' ? viewParam : undefined}
          onNavigate={handleNavigate}
          onQuickSearch={handleQuickSearch}
          onOpenCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
        />

        {/* Center Main Column + Docked Floating Player Pill */}
        <div className="flex-1 flex flex-col min-w-0 h-full relative">
          <main
            className={`flex-1 overflow-y-auto px-4 sm:px-6 lg:px-7 pt-5 lg:pt-6 transition-all ${
              hasActivePlayer ? 'pb-36 md:pb-4' : 'pb-20 md:pb-6'
            }`}
          >
            <YouTubeQuotaBanner />

            {currentView === 'home' && (
              <HomePage
                onNavigate={handleNavigate}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'search' && (
              <SearchPage
                key={quickSearchSeed?.nonce || 'search'}
                initialQuery={quickSearchSeed?.q}
                onNavigate={handleNavigate}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'library' && (
              <LibraryPage
                initialTab="liked"
                onNavigate={handleNavigate}
                onOpenCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'library-liked' && (
              <LibraryPage
                initialTab="liked"
                onNavigate={handleNavigate}
                onOpenCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'library-playlists' && (
              <LibraryPage
                initialTab="playlists"
                onNavigate={handleNavigate}
                onOpenCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'library-local' && (
              <LibraryPage
                initialTab="local"
                onNavigate={handleNavigate}
                onOpenCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'library-history' && (
              <LibraryPage
                initialTab="history"
                onNavigate={handleNavigate}
                onOpenCreatePlaylist={() => setIsCreatePlaylistOpen(true)}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'downloads' && (
              <DownloadsPage
                onNavigate={handleNavigate}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'settings' && <SettingsPage onShowToast={showToast} />}

            {currentView === 'album' && viewParam && (
              <AlbumPage
                albumId={viewParam}
                onNavigate={handleNavigate}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'artist' && viewParam && (
              <ArtistPage
                artistId={viewParam}
                onNavigate={handleNavigate}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}

            {currentView === 'playlist' && viewParam && (
              <PlaylistPage
                playlistId={viewParam}
                onNavigate={handleNavigate}
                onOpenAddToPlaylist={handleOpenAddToPlaylist}
                onShowToast={showToast}
              />
            )}
          </main>

          {/* Docked Apple-Style Frosted Player Pill (Desktop inline at bottom of center column, Mobile fixed above BottomNav) */}
          <MusicPlayer onOpenAddToPlaylist={handleOpenAddToPlaylist} />
        </div>

        {/* Right Glass Panel: YouTube Video (when active) + Synced Subtitle Lyrics, or Recommended + Top Artists */}
        <RightPanel onNavigate={handleNavigate} onVideoSlotChange={handleVideoSlotChange} />
      </div>

      {/* Visible Official YouTube IFrame Player (docked top-right on desktop, floating on mobile/tablet) */}
      <YouTubeEmbedPlayer slotRect={videoSlotRect} />

      {/* Mobile Bottom Navigation Bar */}
      <BottomNav
        currentView={currentView}
        onNavigate={handleNavigate}
        hasActivePlayer={hasActivePlayer}
      />

      {/* Modals & Overlays */}
      <FullscreenPlayer onOpenAddToPlaylist={handleOpenAddToPlaylist} />
      <LyricsView />
      <QueueDrawer />

      {/* Add to playlist modal */}
      <AddToPlaylistModal
        song={selectedSongForPlaylist}
        isOpen={isAddToPlaylistOpen}
        onClose={() => {
          setIsAddToPlaylistOpen(false);
          setSelectedSongForPlaylist(null);
        }}
        onSuccess={(playlistName) =>
          showToast('Ditambahkan ke Playlist', `Lagu ditambahkan ke "${playlistName}"`, 'success')
        }
      />

      {/* Create playlist modal */}
      <CreatePlaylistModal
        isOpen={isCreatePlaylistOpen}
        onClose={() => setIsCreatePlaylistOpen(false)}
        onSuccess={(name) =>
          showToast('Playlist Dibuat', `"${name}" siap ditambahkan lagu`, 'success')
        }
        onCreated={(playlist) => handleNavigate('playlist', playlist.id)}
      />

      {/* Toast Feedback Container */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default function App() {
  return (
    <AppearanceProvider>
      <LibraryProvider>
        <PlayerProvider>
          <MainAppContent />
        </PlayerProvider>
      </LibraryProvider>
    </AppearanceProvider>
  );
}
