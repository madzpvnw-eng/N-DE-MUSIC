import React, { useState, useEffect } from 'react';
import { X, Search, Plus, Check, Loader2, Heart, History, FolderOpen, Download, ListMusic } from 'lucide-react';
import { Playlist, Song } from '../../types';
import { useLibrary } from '../../store/libraryContext';
import { musicService } from '../../services/musicService';

interface AddSongsToPlaylistModalProps {
  playlist: Playlist;
  isOpen: boolean;
  onClose: () => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

type PickerTab = 'search' | 'liked' | 'history' | 'local' | 'downloads';

const FALLBACK_ART =
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&auto=format&fit=crop&q=80';

export const AddSongsToPlaylistModal: React.FC<AddSongsToPlaylistModalProps> = ({
  playlist,
  isOpen,
  onClose,
  onShowToast,
}) => {
  const { likedSongs, history, localSongs, downloadedSongs, addSongToPlaylist, removeSongFromPlaylist } =
    useLibrary();

  const [tab, setTab] = useState<PickerTab>('search');
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<'all' | 'audius' | 'youtube'>('all');
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSearchError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const songIdsInPlaylist = new Set(playlist.songs.map((s) => s.id));

  const runSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setIsSearching(true);
    setHasSearched(true);
    setSearchError(null);

    try {
      const res = await musicService.search(q, 'songs', source);
      setSearchResults(res.songs || []);
      if ((res.songs || []).length === 0 && source === 'youtube') {
        const ytErr = musicService.getYouTubeLastError();
        if (ytErr.message) setSearchError(ytErr.message);
      }
    } catch {
      setSearchError('Gagal mencari lagu. Coba lagi sebentar.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleToggleSong = async (song: Song) => {
    if (songIdsInPlaylist.has(song.id)) {
      await removeSongFromPlaylist(playlist.id, song.id);
      onShowToast('Dihapus dari Playlist', song.title, 'info');
    } else {
      await addSongToPlaylist(playlist.id, song);
      onShowToast('Ditambahkan ke Playlist', `${song.title} → ${playlist.name}`, 'success');
    }
  };

  const displayedSongs: Song[] = (() => {
    if (tab === 'search') return searchResults;
    if (tab === 'liked') return likedSongs;
    if (tab === 'history') return history.map((h) => h.song);
    if (tab === 'local') return localSongs;
    return downloadedSongs;
  })();

  const renderBadge = (song: Song) => {
    if (song.source === 'youtube-music') {
      return (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono font-bold shrink-0">
          YOUTUBE
        </span>
      );
    }
    if (song.source === 'local') {
      return (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono font-bold shrink-0">
          LOCAL
        </span>
      );
    }
    if (song.source === 'audius' || song.source === 'external') {
      return (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono font-bold shrink-0">
          AUDIUS
        </span>
      );
    }
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl apple-glass-modal p-5 sm:p-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-[#7ee8a8]/10 border border-[#7ee8a8]/20 flex items-center justify-center text-[#7ee8a8] shrink-0">
              <ListMusic className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">
                Tambah Lagu ke Playlist
              </h3>
              <p className="text-[11px] text-white/50 truncate">
                {playlist.name} • {playlist.songs.length} lagu tersimpan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-3 shrink-0">
          {[
            { id: 'search' as PickerTab, label: 'Cari Lagu', icon: Search },
            { id: 'liked' as PickerTab, label: `Favorit (${likedSongs.length})`, icon: Heart },
            { id: 'history' as PickerTab, label: `Riwayat (${history.length})`, icon: History },
            { id: 'downloads' as PickerTab, label: `Offline (${downloadedSongs.length})`, icon: Download },
            { id: 'local' as PickerTab, label: `Lokal (${localSongs.length})`, icon: FolderOpen },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider shrink-0 transition ${
                  active
                    ? 'bg-white text-black'
                    : 'bg-white/5 text-white/50 hover:text-white hover:bg-white/10 border border-white/5'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search Form */}
        {tab === 'search' && (
          <div className="space-y-2 pb-3 shrink-0">
            <form onSubmit={runSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ketik judul lagu atau artis lalu tekan Enter..."
                  autoFocus
                  className="w-full rounded-xl bg-white/5 border border-white/10 pl-9 pr-3 py-2.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#7ee8a8] font-medium"
                />
              </div>
              <button
                type="submit"
                disabled={!query.trim() || isSearching}
                className="rounded-xl bg-[#7ee8a8] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:opacity-90 transition disabled:opacity-50 shrink-0"
              >
                {isSearching ? 'Mencari...' : 'Cari'}
              </button>
            </form>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="text-white/40 uppercase tracking-wider font-bold mr-1">Sumber:</span>
              {[
                { id: 'all' as const, label: 'Semua' },
                { id: 'audius' as const, label: 'Audius (Tanpa Kuota)' },
                { id: 'youtube' as const, label: 'YouTube API' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSource(s.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider transition ${
                    source === s.id
                      ? 'bg-[#7ee8a8]/20 text-[#7ee8a8] border border-[#7ee8a8]/40'
                      : 'bg-white/5 text-white/40 hover:text-white border border-white/5'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Song List */}
        <div className="flex-1 overflow-y-auto min-h-[200px] space-y-1.5 pr-1">
          {tab === 'search' && isSearching ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-white/50">
              <Loader2 className="w-6 h-6 animate-spin text-[#7ee8a8]" />
              <p className="text-xs">Mencari lagu...</p>
            </div>
          ) : tab === 'search' && searchError ? (
            <div className="py-10 text-center text-amber-400 text-xs px-4">{searchError}</div>
          ) : displayedSongs.length === 0 ? (
            <div className="py-12 text-center text-white/40 space-y-1">
              <p className="text-xs font-semibold">
                {tab === 'search'
                  ? hasSearched
                    ? 'Tidak ada lagu ditemukan. Coba kata kunci atau sumber lain.'
                    : 'Cari lagu yang ingin kamu masukkan ke playlist ini.'
                  : 'Belum ada lagu di daftar ini.'}
              </p>
            </div>
          ) : (
            displayedSongs.map((song, idx) => {
              const added = songIdsInPlaylist.has(song.id);
              return (
                <div
                  key={`${song.id}-${idx}`}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 transition"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={song.album.artwork || FALLBACK_ART}
                      alt={song.title}
                      onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_ART) e.currentTarget.src = FALLBACK_ART;
                      }}
                      className="w-10 h-10 rounded-lg object-cover bg-[#222] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase tracking-tight text-white truncate">
                        {song.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                        <span className="text-[10px] text-white/40 uppercase truncate">{song.artist.name}</span>
                        {renderBadge(song)}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleSong(song)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 transition ${
                      added
                        ? 'bg-[#7ee8a8]/15 text-[#7ee8a8] border border-[#7ee8a8]/30 hover:bg-rose-500/15 hover:text-rose-400 hover:border-rose-500/30'
                        : 'bg-white text-black hover:bg-[#7ee8a8]'
                    }`}
                    title={added ? 'Klik untuk menghapus dari playlist' : 'Tambah ke playlist'}
                  >
                    {added ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Ada</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>Tambah</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-white/40">
            Total <strong className="text-white">{playlist.songs.length}</strong> lagu di playlist ini
          </span>
          <button
            onClick={onClose}
            className="rounded-xl bg-white px-5 py-2 text-xs font-black uppercase tracking-wider text-black hover:scale-105 transition"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
