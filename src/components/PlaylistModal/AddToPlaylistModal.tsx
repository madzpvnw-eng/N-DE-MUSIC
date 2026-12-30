import React, { useState } from 'react';
import { X, Plus, Check, ListMusic } from 'lucide-react';
import { Song, Playlist } from '../../types';
import { useLibrary } from '../../store/libraryContext';

interface AddToPlaylistModalProps {
  song: Song | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (playlistName: string) => void;
}

export const AddToPlaylistModal: React.FC<AddToPlaylistModalProps> = ({
  song,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { playlists, addSongToPlaylist, createPlaylist } = useLibrary();
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  if (!isOpen || !song) return null;

  const fallbackCover =
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&auto=format&fit=crop&q=80';

  const handleClose = () => {
    setIsCreating(false);
    setNewTitle('');
    onClose();
  };

  const handleSelect = async (p: Playlist) => {
    await addSongToPlaylist(p.id, song);
    onSuccess(p.name);
    handleClose();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = await createPlaylist(newTitle.trim());
    await addSongToPlaylist(created.id, song);
    onSuccess(created.name);
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md rounded-3xl apple-glass-modal p-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-[#7ee8a8]/10 border border-[#7ee8a8]/20 flex items-center justify-center text-[#7ee8a8] shrink-0">
              <ListMusic className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">Tambah ke Playlist</h3>
              <p className="text-[11px] text-white/50 truncate max-w-[240px] uppercase tracking-wider">
                {song.title} • {song.artist.name}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Existing playlists */}
        <div className="mt-3 max-h-60 overflow-y-auto space-y-1.5 pr-1">
          {playlists.length === 0 ? (
            <p className="py-6 text-center text-xs text-white/40">
              Belum ada playlist. Buat playlist pertamamu di bawah.
            </p>
          ) : (
            playlists.map((playlist) => {
              const alreadyIn = playlist.songs.some((s) => s.id === song.id);
              return (
                <button
                  key={playlist.id}
                  onClick={() => !alreadyIn && handleSelect(playlist)}
                  disabled={alreadyIn}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition text-left ${
                    alreadyIn
                      ? 'border-[#7ee8a8]/30 bg-[#7ee8a8]/10 cursor-default'
                      : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={playlist.coverUrl || song.album.artwork || fallbackCover}
                      alt={playlist.name}
                      onError={(e) => {
                        if (e.currentTarget.src !== fallbackCover) {
                          e.currentTarget.src = fallbackCover;
                        }
                      }}
                      className="w-10 h-10 rounded-lg object-cover bg-[#222] shrink-0"
                    />
                    <div className="truncate">
                      <p className="text-xs font-bold uppercase tracking-tight text-white truncate">{playlist.name}</p>
                      <p className="text-[10px] uppercase tracking-wider text-white/40">{playlist.songs.length} lagu</p>
                    </div>
                  </div>
                  {alreadyIn ? (
                    <span className="flex items-center gap-1 text-[10px] text-[#7ee8a8] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#7ee8a8]/10 border border-[#7ee8a8]/20 shrink-0">
                      <Check className="w-3 h-3" /> Ada
                    </span>
                  ) : (
                    <span className="text-[11px] text-white/50 hover:text-white font-bold uppercase tracking-wider shrink-0">
                      + Pilih
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* New playlist section */}
        <div className="mt-4 pt-3 border-t border-white/10">
          {isCreating ? (
            <form onSubmit={handleCreate} className="flex gap-2">
              <input
                type="text"
                maxLength={60}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Nama playlist baru..."
                autoFocus
                className="flex-1 rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#7ee8a8] font-bold"
              />
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="rounded-xl bg-[#7ee8a8] px-4 py-2 text-xs font-black uppercase tracking-wider text-black hover:scale-105 active:scale-95 transition disabled:opacity-50 shadow-lg shadow-[#7ee8a8]/20"
              >
                Buat
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs font-bold uppercase tracking-wider text-white/50 hover:text-white"
              >
                Batal
              </button>
            </form>
          ) : (
            <button
              onClick={() => setIsCreating(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-[#7ee8a8]/40 text-xs font-bold uppercase tracking-wider text-[#7ee8a8] hover:text-black hover:bg-[#7ee8a8] transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Playlist Baru</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
