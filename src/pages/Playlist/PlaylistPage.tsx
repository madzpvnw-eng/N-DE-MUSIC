import React, { useEffect, useState } from 'react';
import { Play, Shuffle, ArrowLeft, Edit3, Trash2, ListMusic, Plus } from 'lucide-react';
import { Playlist, Song } from '../../types';
import { useLibrary } from '../../store/libraryContext';
import { usePlayer } from '../../store/playerContext';
import { SongRow } from '../../components/SongRow/SongRow';
import { CreatePlaylistModal } from '../../components/PlaylistModal/CreatePlaylistModal';
import { AddSongsToPlaylistModal } from '../../components/PlaylistModal/AddSongsToPlaylistModal';
import { NavView } from '../../components/Sidebar/Sidebar';

interface PlaylistPageProps {
  playlistId: string;
  onNavigate: (view: NavView, param?: string) => void;
  onOpenAddToPlaylist: (song: Song) => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

const FALLBACK_COVER =
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80';

export const PlaylistPage: React.FC<PlaylistPageProps> = ({
  playlistId,
  onNavigate,
  onOpenAddToPlaylist,
  onShowToast,
}) => {
  const { playlists, deletePlaylist, removeSongFromPlaylist } = useLibrary();
  const { playSong, toggleShuffle } = usePlayer();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingSongs, setIsAddingSongs] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    const found = playlists.find((p) => p.id === playlistId);
    setPlaylist(found || null);
    setConfirmingDelete(false);
  }, [playlists, playlistId]);

  if (!playlist) {
    return (
      <div className="py-20 text-center text-white/40 space-y-2">
        <ListMusic className="w-10 h-10 mx-auto opacity-40 mb-2" />
        <p className="text-xs">Playlist tidak ditemukan atau sudah dihapus.</p>
        <button
          onClick={() => onNavigate('library-playlists')}
          className="text-xs text-[#7ee8a8] underline"
        >
          Kembali ke Playlists
        </button>
      </div>
    );
  }

  const handlePlayAll = () => {
    if (playlist.songs.length > 0) {
      playSong(playlist.songs[0], playlist.songs);
    }
  };

  const handleShufflePlay = () => {
    if (playlist.songs.length > 0) {
      const randomIdx = Math.floor(Math.random() * playlist.songs.length);
      toggleShuffle();
      playSong(playlist.songs[randomIdx], playlist.songs);
    }
  };

  const handleConfirmDelete = async () => {
    await deletePlaylist(playlist.id);
    onShowToast('Playlist Dihapus', playlist.name, 'info');
    onNavigate('library-playlists');
  };

  const handleRemoveTrack = async (songId: string, songTitle: string) => {
    await removeSongFromPlaylist(playlist.id, songId);
    onShowToast('Dihapus dari Playlist', songTitle, 'info');
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      <button
        onClick={() => onNavigate('library-playlists')}
        className="flex items-center gap-1.5 text-xs font-semibold text-white/50 hover:text-white transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Semua Playlist</span>
      </button>

      {/* Playlist Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 pb-6 border-b border-white/10">
        <img
          src={playlist.coverUrl || FALLBACK_COVER}
          alt={playlist.name}
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_COVER) e.currentTarget.src = FALLBACK_COVER;
          }}
          className="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl object-cover shadow-2xl border border-white/10 shrink-0 bg-[#222]"
        />
        <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
          <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#7ee8a8]">
            {playlist.isCustom ? 'Playlist Kustom' : 'Mix Pilihan'}
          </span>
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-white tracking-tight truncate">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-xs sm:text-sm text-white/60 max-w-xl leading-relaxed">
              {playlist.description}
            </p>
          )}
          <p className="text-xs text-white/40 uppercase tracking-wider font-medium">
            {playlist.songs.length} lagu
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-3">
            {playlist.songs.length > 0 && (
              <>
                <button
                  onClick={handlePlayAll}
                  className="flex items-center gap-2 rounded-xl bg-white text-black px-6 py-2.5 text-xs font-black uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Putar</span>
                </button>
                <button
                  onClick={handleShufflePlay}
                  className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white hover:bg-white/10 transition"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Acak</span>
                </button>
              </>
            )}

            {playlist.isCustom && (
              <>
                <button
                  onClick={() => setIsAddingSongs(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#7ee8a8] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:scale-105 active:scale-95 transition shadow-lg shadow-[#7ee8a8]/20"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Tambah Lagu</span>
                </button>
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-white hover:bg-white/10 transition"
                  title="Edit nama atau deskripsi"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {confirmingDelete ? (
                  <div className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 rounded-xl px-2.5 py-1.5">
                    <span className="text-[11px] font-bold text-rose-300">Hapus playlist?</span>
                    <button
                      onClick={handleConfirmDelete}
                      className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-black uppercase hover:bg-rose-600 transition"
                    >
                      Ya
                    </button>
                    <button
                      onClick={() => setConfirmingDelete(false)}
                      className="px-2.5 py-1 rounded-lg bg-white/10 text-white/70 text-[10px] font-bold uppercase hover:text-white transition"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmingDelete(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 transition"
                    title="Hapus playlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Track List */}
      <div className="space-y-1">
        {playlist.songs.length === 0 ? (
          <div className="py-16 text-center text-white/40 space-y-3">
            <ListMusic className="w-10 h-10 mx-auto opacity-30" />
            <p className="text-xs font-bold uppercase tracking-wider text-white/60">Playlist ini masih kosong</p>
            <p className="text-[11px] text-white/40">
              Tambahkan lagu dari pencarian, Favorit, Riwayat, atau file lokal.
            </p>
            {playlist.isCustom && (
              <button
                onClick={() => setIsAddingSongs(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7ee8a8] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:scale-105 transition shadow-lg shadow-[#7ee8a8]/20 mt-2"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Tambah Lagu Sekarang</span>
              </button>
            )}
          </div>
        ) : (
          playlist.songs.map((song, i) => (
            <SongRow
              key={`${song.id}-${i}`}
              song={song}
              index={i}
              playlistContext={playlist.songs}
              onOpenAddToPlaylist={onOpenAddToPlaylist}
              onRemoveFromPlaylist={
                playlist.isCustom ? () => handleRemoveTrack(song.id, song.title) : undefined
              }
              onShowToast={onShowToast}
              onNavigateToAlbum={(id) => onNavigate('album', id)}
              onNavigateToArtist={(id) => onNavigate('artist', id)}
            />
          ))
        )}
      </div>

      {/* Add Songs Modal */}
      {playlist.isCustom && (
        <AddSongsToPlaylistModal
          playlist={playlist}
          isOpen={isAddingSongs}
          onClose={() => setIsAddingSongs(false)}
          onShowToast={onShowToast}
        />
      )}

      {/* Edit Modal */}
      <CreatePlaylistModal
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        onSuccess={(name) => onShowToast('Playlist Diperbarui', name, 'success')}
        editId={playlist.id}
        initialName={playlist.name}
        initialDesc={playlist.description}
      />
    </div>
  );
};
