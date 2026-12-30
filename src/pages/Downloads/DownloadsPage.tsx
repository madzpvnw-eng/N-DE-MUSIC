import React from 'react';
import { Download, HardDrive, Trash2, Play, Music2, CheckCircle2 } from 'lucide-react';
import { useLibrary } from '../../store/libraryContext';
import { usePlayer } from '../../store/playerContext';
import { SongRow } from '../../components/SongRow/SongRow';
import { Song } from '../../types';
import { NavView } from '../../components/Sidebar/Sidebar';

interface DownloadsPageProps {
  onNavigate: (view: NavView, param?: string) => void;
  onOpenAddToPlaylist: (song: Song) => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

export const DownloadsPage: React.FC<DownloadsPageProps> = ({
  onNavigate,
  onOpenAddToPlaylist,
  onShowToast,
}) => {
  const { downloadedSongs, storageUsage, removeDownload } = useLibrary();
  const { playSong } = usePlayer();

  const handleClearAll = async () => {
    if (confirm('Are you sure you want to remove all offline downloaded tracks?')) {
      for (const song of downloadedSongs) {
        await removeDownload(song.id);
      }
      onShowToast('Offline Storage Cleared', 'All cached tracks were removed.', 'info');
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Offline Storage Dashboard Banner */}
      <div className="rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#7ee8a8] uppercase">
              <CheckCircle2 className="w-4 h-4" />
              <span>Offline Storage Vault</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black uppercase text-white tracking-tight">
              Downloaded Tracks
            </h1>
            <p className="text-xs text-white/50 max-w-lg leading-relaxed">
              These tracks are saved directly to your browser’s persistent IndexedDB storage for seamless playback even with zero internet connection.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 bg-black/40 p-4 rounded-xl border border-white/10">
            <div className="flex items-center gap-2 text-xs text-white/50">
              <HardDrive className="w-4 h-4 text-[#7ee8a8]" />
              <span className="uppercase font-bold tracking-wider">Storage:</span>
              <strong className="text-white font-mono">{storageUsage.formatted}</strong>
            </div>
            <span className="text-[11px] uppercase tracking-wider text-white/40">
              {downloadedSongs.length} {downloadedSongs.length === 1 ? 'song cached' : 'songs cached'}
            </span>
          </div>
        </div>

        {downloadedSongs.length > 0 && (
          <div className="flex items-center gap-3 pt-6 border-t border-white/10 mt-6">
            <button
              onClick={() => playSong(downloadedSongs[0], downloadedSongs)}
              className="flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:scale-105 active:scale-95 transition shadow-lg shadow-white/10"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play All Offline</span>
            </button>

            <button
              onClick={handleClearAll}
              className="flex items-center gap-2 rounded-xl bg-white/5 hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-rose-400 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Downloads</span>
            </button>
          </div>
        )}
      </div>

      {/* Track List */}
      <div className="space-y-4">
        {downloadedSongs.length === 0 ? (
          <div className="text-center py-20 text-white/40 space-y-2">
            <Download className="w-12 h-12 mx-auto text-white/20 stroke-1" />
            <p className="text-sm font-bold uppercase tracking-wider">No offline downloads yet</p>
            <p className="text-xs text-white/30">
              Click the download icon on any supported track to make it available without an internet connection.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {downloadedSongs.map((song, i) => (
              <SongRow
                key={song.id}
                song={song}
                index={i}
                playlistContext={downloadedSongs}
                onOpenAddToPlaylist={onOpenAddToPlaylist}
                onShowToast={onShowToast}
                onNavigateToAlbum={(id) => onNavigate('album', id)}
                onNavigateToArtist={(id) => onNavigate('artist', id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
