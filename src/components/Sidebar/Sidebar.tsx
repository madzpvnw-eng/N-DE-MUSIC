import React, { useState } from 'react';
import {
  Home,
  Compass,
  Search,
  Heart,
  ListMusic,
  FolderOpen,
  Download,
  History,
  Plus,
  Settings,
  Image as ImageIcon,
} from 'lucide-react';
import { PWAInstallButton } from '../PWAInstallButton';
import { useLibrary } from '../../store/libraryContext';

export type NavView =
  | 'home'
  | 'search'
  | 'library'
  | 'library-liked'
  | 'library-playlists'
  | 'library-local'
  | 'library-history'
  | 'downloads'
  | 'settings'
  | 'album'
  | 'artist'
  | 'playlist';

interface SidebarProps {
  currentView: NavView;
  activePlaylistId?: string;
  onNavigate: (view: NavView, param?: string) => void;
  onQuickSearch?: (query: string) => void;
  onOpenCreatePlaylist: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  activePlaylistId,
  onNavigate,
  onQuickSearch,
  onOpenCreatePlaylist,
}) => {
  const { likedSongs, downloadedSongs, localSongs, playlists } = useLibrary();
  const [quickQuery, setQuickQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onQuickSearch) {
      onQuickSearch(quickQuery.trim());
    } else {
      onNavigate('search');
    }
  };

  const navItemClass = (active: boolean) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors whitespace-nowrap ${
      active
        ? 'bg-white/18 text-white font-semibold shadow-sm'
        : 'text-white/70 hover:text-white hover:bg-white/10 font-medium'
    }`;

  return (
    <aside className="hidden md:flex flex-col w-[224px] lg:w-[238px] shrink-0 apple-glass-sidebar p-4 lg:p-5 h-full select-none">
      {/* Clean Apple-Style Wordmark */}
      <button
        onClick={() => onNavigate('home')}
        className="text-left px-1 pt-1 pb-4 group focus-visible:outline-none"
      >
        <h1 className="text-[24px] font-bold tracking-tight text-white/95 leading-none whitespace-nowrap group-hover:opacity-90 transition">
          NØDE Music
        </h1>
      </button>

      {/* Compact Frosted Search Field */}
      <form onSubmit={handleSearchSubmit} className="mb-5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-white/55 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search..."
            className="w-full rounded-full bg-black/15 hover:bg-black/20 focus:bg-black/25 border border-white/15 pl-8 pr-3 py-1.5 text-[12px] text-white placeholder-white/55 focus:outline-none focus:border-white/35 transition"
          />
        </div>
      </form>

      {/* Scrollable Navigation Groups */}
      <div className="flex-1 overflow-y-auto scrollbar-none space-y-5 pr-0.5">
        {/* Primary Group */}
        <nav className="space-y-0.5">
          <button onClick={() => onNavigate('home')} className={navItemClass(currentView === 'home')}>
            <span className="flex items-center gap-2.5 min-w-0">
              <Home className="w-4 h-4 shrink-0" />
              <span className="truncate">Home</span>
            </span>
          </button>

          <button onClick={() => onNavigate('search')} className={navItemClass(currentView === 'search')}>
            <span className="flex items-center gap-2.5 min-w-0">
              <Compass className="w-4 h-4 shrink-0" />
              <span className="truncate">Discover</span>
            </span>
          </button>

          <button
            onClick={() => onNavigate('library-liked')}
            className={navItemClass(currentView === 'library-liked')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Heart className="w-4 h-4 shrink-0" />
              <span className="truncate">Liked songs</span>
            </span>
            {likedSongs.length > 0 && (
              <span className="text-[11px] tabular-nums text-white/55">{likedSongs.length}</span>
            )}
          </button>

          <button
            onClick={() => onNavigate('library-playlists')}
            className={navItemClass(currentView === 'library-playlists')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ListMusic className="w-4 h-4 shrink-0" />
              <span className="truncate">Playlists</span>
            </span>
            {playlists.length > 0 && (
              <span className="text-[11px] tabular-nums text-white/55">{playlists.length}</span>
            )}
          </button>
        </nav>

        {/* Library Group */}
        <nav className="space-y-0.5 pt-3 border-t border-white/12">
          <button
            onClick={() => onNavigate('downloads')}
            className={navItemClass(currentView === 'downloads')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Download className="w-4 h-4 shrink-0" />
              <span className="truncate">Offline</span>
            </span>
            {downloadedSongs.length > 0 && (
              <span className="text-[11px] tabular-nums text-white/55">{downloadedSongs.length}</span>
            )}
          </button>

          <button
            onClick={() => onNavigate('library-local')}
            className={navItemClass(currentView === 'library-local')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span className="truncate">Local music</span>
            </span>
            {localSongs.length > 0 && (
              <span className="text-[11px] tabular-nums text-white/55">{localSongs.length}</span>
            )}
          </button>

          <button
            onClick={() => onNavigate('library-history')}
            className={navItemClass(currentView === 'library-history')}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <History className="w-4 h-4 shrink-0" />
              <span className="truncate">Recently played</span>
            </span>
          </button>
        </nav>

        {/* Playlist Actions & List */}
        <div className="space-y-1 pt-3 border-t border-white/12">
          <button
            onClick={onOpenCreatePlaylist}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-white/80 hover:text-white hover:bg-white/12 transition"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">Create new playlist</span>
          </button>

          {playlists.length > 0 && (
            <div className="space-y-0.5 pt-1">
              {playlists.map((pl) => {
                const isActive = currentView === 'playlist' && activePlaylistId === pl.id;
                return (
                  <button
                    key={pl.id}
                    onClick={() => onNavigate('playlist', pl.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[12px] text-left transition ${
                      isActive
                        ? 'bg-white/16 text-white font-semibold'
                        : 'text-white/60 hover:text-white hover:bg-white/10 font-medium'
                    }`}
                  >
                    <span className="truncate">{pl.name}</span>
                    <span className="text-[10px] tabular-nums text-white/45 shrink-0">
                      {pl.songs.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Utility */}
      <div className="pt-3 mt-2 border-t border-white/12 space-y-2 shrink-0">
        <PWAInstallButton className="w-full justify-center" />
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onNavigate('settings')}
            className={`${navItemClass(currentView === 'settings')} flex-1 min-w-0`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">Settings</span>
            </span>
          </button>
          <button
            onClick={() => onNavigate('settings')}
            className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/12 border border-white/10 transition shrink-0"
            title="Pengaturan Background"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
