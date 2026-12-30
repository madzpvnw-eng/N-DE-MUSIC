import React, { useState, useRef, useEffect } from 'react';
import {
  Heart,
  ListMusic,
  FolderOpen,
  History,
  Plus,
  Trash2,
  Upload,
  Play,
  Music2,
} from 'lucide-react';
import { useLibrary } from '../../store/libraryContext';
import { usePlayer } from '../../store/playerContext';
import { SongRow } from '../../components/SongRow/SongRow';
import { Song } from '../../types';
import { NavView } from '../../components/Sidebar/Sidebar';

type LibraryTab = 'liked' | 'playlists' | 'local' | 'history';

interface LibraryPageProps {
  initialTab?: LibraryTab;
  onNavigate: (view: NavView, param?: string) => void;
  onOpenCreatePlaylist: () => void;
  onOpenAddToPlaylist: (song: Song) => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({
  initialTab = 'liked',
  onNavigate,
  onOpenCreatePlaylist,
  onOpenAddToPlaylist,
  onShowToast,
}) => {
  const {
    likedSongs,
    playlists,
    localSongs,
    history,
    deletePlaylist,
    importLocalFiles,
    removeLocalSong,
    clearHistory,
  } = useLibrary();

  const { playSong } = usePlayer();
  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setIsImporting(true);
    const imported = await importLocalFiles(e.target.files);
    setIsImporting(false);
    onShowToast(
      `Imported ${imported.length} Local ${imported.length === 1 ? 'Track' : 'Tracks'}`,
      'Stored directly in your browser offline database.',
      'success'
    );
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setIsImporting(true);
      const imported = await importLocalFiles(e.dataTransfer.files);
      setIsImporting(false);
      onShowToast(
        `Imported ${imported.length} Local ${imported.length === 1 ? 'Track' : 'Tracks'}`,
        'Stored directly in your browser offline database.',
        'success'
      );
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('liked')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              activeTab === 'liked'
                ? 'bg-white text-black shadow-lg shadow-white/10'
                : 'bg-white/5 border border-white/5 text-white/40 hover:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${activeTab === 'liked' ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>Liked ({likedSongs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('playlists')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              activeTab === 'playlists'
                ? 'bg-white text-black shadow-lg shadow-white/10'
                : 'bg-white/5 border border-white/5 text-white/40 hover:text-white'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            <span>Playlists ({playlists.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('local')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              activeTab === 'local'
                ? 'bg-white text-black shadow-lg shadow-white/10'
                : 'bg-white/5 border border-white/5 text-white/40 hover:text-white'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Local Files ({localSongs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              activeTab === 'history'
                ? 'bg-white text-black shadow-lg shadow-white/10'
                : 'bg-white/5 border border-white/5 text-white/40 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History ({history.length})</span>
          </button>
        </div>

        {/* Tab specific top action */}
        {activeTab === 'playlists' && (
          <button
            onClick={onOpenCreatePlaylist}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7ee8a8] text-black text-xs font-black uppercase tracking-wider hover:opacity-90 transition shadow-lg shadow-[#7ee8a8]/20"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Buat Playlist</span>
          </button>
        )}

        {activeTab === 'local' && (
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7ee8a8] text-black text-xs font-black uppercase tracking-wider hover:opacity-90 transition disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{isImporting ? 'Importing...' : 'Add Audio Files'}</span>
            </button>
          </div>
        )}

        {activeTab === 'history' && history.length > 0 && (
          <button
            onClick={clearHistory}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* LIKED SONGS TAB */}
      {activeTab === 'liked' && (
        <div className="space-y-4">
          {likedSongs.length === 0 ? (
            <div className="text-center py-20 text-slate-400 space-y-2">
              <Heart className="w-12 h-12 mx-auto text-slate-600 stroke-1" />
              <p className="text-sm font-semibold">No liked songs yet</p>
              <p className="text-xs text-slate-500">Tap the heart icon on any song to save it here.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-white/40">{likedSongs.length} favorites</span>
                <button
                  onClick={() => playSong(likedSongs[0], likedSongs)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-black text-xs font-black uppercase tracking-wider hover:scale-105 active:scale-95 transition shadow-lg shadow-white/10"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play All</span>
                </button>
              </div>

              <div className="space-y-1">
                {likedSongs.map((song, i) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    index={i}
                    playlistContext={likedSongs}
                    onOpenAddToPlaylist={onOpenAddToPlaylist}
                    onShowToast={onShowToast}
                    onNavigateToAlbum={(id) => onNavigate('album', id)}
                    onNavigateToArtist={(id) => onNavigate('artist', id)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* PLAYLISTS TAB */}
      {activeTab === 'playlists' && (
        <div className="space-y-4">
          {playlists.length === 0 ? (
            <div className="text-center py-20 text-white/40 space-y-3">
              <ListMusic className="w-12 h-12 mx-auto text-white/20 stroke-1" />
              <p className="text-sm font-bold uppercase tracking-wider">Belum ada playlist</p>
              <p className="text-xs text-white/30">Buat playlist kustom untuk mengumpulkan lagu favoritmu.</p>
              <button
                onClick={onOpenCreatePlaylist}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7ee8a8] text-black text-xs font-black uppercase tracking-wider hover:scale-105 transition shadow-lg shadow-[#7ee8a8]/20 mt-2"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Buat Playlist Pertama</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Quick Create Card */}
              <button
                onClick={onOpenCreatePlaylist}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl border-2 border-dashed border-[#7ee8a8]/35 hover:border-[#7ee8a8] bg-[#7ee8a8]/5 hover:bg-[#7ee8a8]/10 transition text-left group"
              >
                <div className="w-14 h-14 rounded-xl bg-[#7ee8a8]/15 group-hover:bg-[#7ee8a8] text-[#7ee8a8] group-hover:text-black flex items-center justify-center shrink-0 transition">
                  <Plus className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#7ee8a8]">
                    Buat Playlist Baru
                  </h4>
                  <p className="text-[11px] text-white/40 mt-0.5 truncate">
                    Kumpulkan lagu YouTube, Audius, & Lokal
                  </p>
                </div>
              </button>

              {playlists.map((pl) => {
                const isConfirming = confirmDeleteId === pl.id;
                const fallbackCover =
                  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80';
                return (
                  <div
                    key={pl.id}
                    onClick={() => onNavigate('playlist', pl.id)}
                    className="group relative flex items-center justify-between p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition cursor-pointer shadow-lg"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={pl.coverUrl || fallbackCover}
                        alt={pl.name}
                        onError={(e) => {
                          if (e.currentTarget.src !== fallbackCover) {
                            e.currentTarget.src = fallbackCover;
                          }
                        }}
                        className="w-14 h-14 rounded-xl object-cover bg-[#222] shadow shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold uppercase tracking-tight text-white truncate group-hover:text-[#7ee8a8] transition-colors">
                          {pl.name}
                        </h4>
                        <p className="text-[11px] text-white/40 uppercase tracking-wider truncate mt-0.5">
                          {pl.songs.length} lagu
                        </p>
                        {pl.description && (
                          <p className="text-[10px] text-white/30 truncate mt-0.5">{pl.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isConfirming ? (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => {
                              deletePlaylist(pl.id);
                              setConfirmDeleteId(null);
                              onShowToast('Playlist Dihapus', pl.name, 'info');
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-bold uppercase"
                          >
                            Hapus
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg bg-white/10 text-white/70 text-[10px] font-bold uppercase"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <>
                          {pl.songs.length > 0 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                playSong(pl.songs[0], pl.songs);
                              }}
                              className="h-8 w-8 rounded-full bg-white text-black flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition shadow"
                              title="Putar Playlist"
                            >
                              <Play className="w-3.5 h-3.5 fill-current translate-x-0.5" />
                            </button>
                          )}
                          {pl.isCustom && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(pl.id);
                              }}
                              className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-white/10 transition"
                              title="Hapus Playlist"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LOCAL FILES TAB */}
      {activeTab === 'local' && (
        <div className="space-y-4">
          {/* Drag and Drop Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-2xl border-2 border-dashed border-white/10 hover:border-[#7ee8a8]/50 bg-white/5 hover:bg-white/10 p-6 text-center cursor-pointer transition space-y-2"
          >
            <FolderOpen className="w-10 h-10 mx-auto text-[#7ee8a8]" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Drop local audio files (.mp3, .wav, .m4a, .ogg) or click to browse
            </h4>
            <p className="text-[11px] text-white/40 max-w-md mx-auto">
              Plays directly on your device. Audio never leaves your computer or phone.
            </p>
          </div>

          {localSongs.length === 0 ? (
            <div className="text-center py-10 text-white/30 text-xs font-bold uppercase tracking-wider">
              No local music imported yet.
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-white/40">{localSongs.length} local files</span>
                <button
                  onClick={() => playSong(localSongs[0], localSongs)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-black text-xs font-black uppercase tracking-wider hover:scale-105 active:scale-95 transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play All Local</span>
                </button>
              </div>

              {localSongs.map((song, i) => (
                <div key={song.id} className="relative group">
                  <SongRow
                    song={song}
                    index={i}
                    playlistContext={localSongs}
                    onOpenAddToPlaylist={onOpenAddToPlaylist}
                    onShowToast={onShowToast}
                  />
                  <button
                    onClick={() => removeLocalSong(song.id)}
                    className="absolute right-12 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-white/40 hover:text-rose-400 opacity-0 group-hover:opacity-100 hover:bg-white/10 transition z-10"
                    title="Remove local track"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HISTORY TAB */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="text-center py-20 text-slate-400 space-y-2">
              <History className="w-12 h-12 mx-auto text-slate-600 stroke-1" />
              <p className="text-sm font-semibold">No listening history yet</p>
              <p className="text-xs text-slate-500">Tracks you play will automatically appear here.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {history.map((item, i) => (
                <SongRow
                  key={`${item.song.id}-${item.playedAt}`}
                  song={item.song}
                  index={i}
                  playlistContext={history.map((h) => h.song)}
                  onOpenAddToPlaylist={onOpenAddToPlaylist}
                  onShowToast={onShowToast}
                  onNavigateToAlbum={(id) => onNavigate('album', id)}
                  onNavigateToArtist={(id) => onNavigate('artist', id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
