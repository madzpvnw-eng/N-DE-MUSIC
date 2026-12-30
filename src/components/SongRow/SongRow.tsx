import React, { useState } from 'react';
import {
  Play,
  Pause,
  Heart,
  Download,
  Check,
  MoreHorizontal,
  Plus,
  ListPlus,
  Radio,
  Trash2,
} from 'lucide-react';
import { Song } from '../../types';
import { usePlayer } from '../../store/playerContext';
import { useLibrary } from '../../store/libraryContext';
import heroFallback from '../../assets/images/hero_music_studio_1798641929572.jpg';

interface SongRowProps {
  song: Song;
  index: number;
  playlistContext?: Song[];
  onOpenAddToPlaylist?: (song: Song) => void;
  onRemoveFromPlaylist?: () => void;
  onShowToast?: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
  onNavigateToAlbum?: (albumId: string) => void;
  onNavigateToArtist?: (artistId: string) => void;
}

export const SongRow: React.FC<SongRowProps> = ({
  song,
  index,
  playlistContext,
  onOpenAddToPlaylist,
  onRemoveFromPlaylist,
  onShowToast,
  onNavigateToAlbum,
  onNavigateToArtist,
}) => {
  const { currentSong, isPlaying, playSong, togglePlay, addToQueue, playNextInQueue } = usePlayer();
  const { isFavorite, toggleFavorite, isDownloaded, downloadSong, removeDownload } = useLibrary();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const isCurrent = currentSong?.id === song.id;
  const liked = isFavorite(song.id);
  const downloaded = isDownloaded(song.id);

  const formatDuration = (seconds: number) => {
    const safe = Number.isFinite(seconds) && seconds >= 0 ? seconds : 0;
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrent) {
      togglePlay();
    } else {
      playSong(song, playlistContext);
    }
  };

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await toggleFavorite(song);
    if (onShowToast) {
      onShowToast(
        liked ? 'Removed from Liked Songs' : 'Added to Liked Songs',
        song.title,
        'success'
      );
    }
  };

  const handleDownloadClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloaded) {
      await removeDownload(song.id);
      if (onShowToast) onShowToast('Removed from Offline Downloads', song.title, 'info');
      return;
    }

    if (!song.canDownload) {
      if (onShowToast) {
        onShowToast(
          'Offline playback is not available for this source.',
          'YouTube tracks cannot be downloaded under Terms of Service.',
          'error'
        );
      }
      return;
    }

    setIsDownloading(true);
    const res = await downloadSong(song);
    setIsDownloading(false);
    if (onShowToast) {
      onShowToast(
        res.success ? 'Downloaded' : 'Download Failed',
        res.message,
        res.success ? 'success' : 'error'
      );
    }
  };

  const sourceLabel =
    song.source === 'youtube-music'
      ? 'YouTube'
      : song.source === 'local'
      ? 'Local'
      : song.source === 'audius' || song.source === 'external'
      ? 'Audius'
      : null;

  return (
    <div
      onClick={handlePlayClick}
      className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors cursor-pointer ${
        isCurrent ? 'bg-white/12' : 'hover:bg-white/10'
      }`}
    >
      {/* Numeric Index / Hover Play */}
      <div className="w-6 flex items-center justify-center shrink-0">
        <span
          className={`text-[12px] font-medium tabular-nums group-hover:hidden ${
            isCurrent ? 'text-[#7ee8a8]' : 'text-white/55'
          }`}
        >
          {index + 1}
        </span>
        <button
          onClick={handlePlayClick}
          className="hidden group-hover:flex text-white transition"
          title={isCurrent && isPlaying ? 'Pause' : 'Play'}
        >
          {isCurrent && isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
        </button>
      </div>

      {/* Rounded Square Artwork */}
      <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-slate-800/60 shadow-sm">
        <img
          src={song.album.artwork || heroFallback}
          alt={song.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== heroFallback) e.currentTarget.src = heroFallback;
          }}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Title & Clean Unboxed Metadata */}
      <div className="flex-1 min-w-0 pr-2">
        <p
          className={`text-[13.5px] font-semibold truncate leading-snug ${
            isCurrent ? 'text-[#7ee8a8]' : 'text-white/95'
          }`}
        >
          {song.title}
        </p>
        <p className="text-[11.5px] text-white/55 truncate flex items-center gap-1.5 leading-snug">
          <span
            onClick={(e) => {
              e.stopPropagation();
              if (onNavigateToArtist) onNavigateToArtist(song.artist.id);
            }}
            className="hover:text-white hover:underline cursor-pointer truncate"
          >
            {song.artist.name}
          </span>
          {sourceLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{sourceLabel}</span>
            </>
          )}
        </p>
      </div>

      {/* Album Column (Desktop) */}
      <div className="hidden lg:block w-40 truncate text-left">
        <span
          onClick={(e) => {
            e.stopPropagation();
            if (onNavigateToAlbum) onNavigateToAlbum(song.album.id);
          }}
          className="text-[12px] text-white/55 hover:text-white hover:underline truncate block"
        >
          {song.album.title}
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Active Equalizer Indicator */}
        {isCurrent && isPlaying && (
          <div className="hidden sm:flex items-end gap-[2px] h-3.5 w-3.5 mr-1" aria-label="Playing">
            <span className="w-[3px] h-full bg-[#7ee8a8] rounded-full eq-bar" style={{ animationDelay: '-0.2s' }} />
            <span className="w-[3px] h-full bg-[#7ee8a8] rounded-full eq-bar" style={{ animationDelay: '-0.5s' }} />
            <span className="w-[3px] h-full bg-[#7ee8a8] rounded-full eq-bar" style={{ animationDelay: '-0.8s' }} />
          </div>
        )}

        {/* Favorite */}
        <button
          onClick={handleFavoriteClick}
          className={`p-1.5 rounded-lg transition ${
            liked
              ? 'text-rose-400'
              : 'text-white/40 hover:text-white sm:opacity-0 sm:group-hover:opacity-100'
          }`}
          title={liked ? 'Remove from Liked' : 'Like'}
        >
          <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-400' : ''}`} />
        </button>

        {/* Quick Add to Playlist */}
        {onOpenAddToPlaylist && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenAddToPlaylist(song);
            }}
            className="p-1.5 rounded-lg text-white/45 hover:text-[#7ee8a8] sm:opacity-0 sm:group-hover:opacity-100 transition"
            title="Tambah ke Playlist"
          >
            <ListPlus className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Remove from Playlist (inline when inside custom playlist) */}
        {onRemoveFromPlaylist && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemoveFromPlaylist();
            }}
            className="p-1.5 rounded-lg text-white/45 hover:text-rose-300 sm:opacity-0 sm:group-hover:opacity-100 transition"
            title="Hapus dari playlist"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Download (non-YouTube only) */}
        {song.canDownload && song.source !== 'youtube-music' && (
          <button
            onClick={handleDownloadClick}
            disabled={isDownloading}
            className={`hidden sm:inline-flex p-1.5 rounded-lg transition ${
              downloaded
                ? 'text-[#7ee8a8]'
                : 'text-white/40 hover:text-white opacity-0 group-hover:opacity-100'
            }`}
            title={downloaded ? 'Downloaded (Click to remove)' : 'Download Offline'}
          >
            {isDownloading ? (
              <div className="w-3.5 h-3.5 border-2 border-[#7ee8a8] border-t-transparent rounded-full animate-spin" />
            ) : downloaded ? (
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {/* Duration */}
        <span className="hidden sm:inline text-[12px] tabular-nums font-mono text-white/60 w-10 text-right">
          {formatDuration(song.duration)}
        </span>

        {/* More Menu */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsMenuOpen(!isMenuOpen);
            }}
            className="p-1.5 text-white/50 hover:text-white rounded-lg hover:bg-white/10 transition"
            title="More options"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {isMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                }}
              />
              <div className="absolute right-0 top-full mt-1 w-44 rounded-xl apple-glass-modal p-1.5 z-50 text-xs text-white/90">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    addToQueue(song);
                    setIsMenuOpen(false);
                    if (onShowToast) onShowToast('Added to Queue', song.title, 'info');
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-white/10 text-left transition-colors"
                >
                  <ListPlus className="w-3.5 h-3.5 text-white/60" />
                  <span>Add to Queue</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    playNextInQueue(song);
                    setIsMenuOpen(false);
                    if (onShowToast) onShowToast('Will Play Next', song.title, 'info');
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-white/10 text-left transition-colors"
                >
                  <Radio className="w-3.5 h-3.5 text-white/60" />
                  <span>Play Next</span>
                </button>
                {onOpenAddToPlaylist && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenAddToPlaylist(song);
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-white/10 text-left border-t border-white/10 mt-0.5 pt-2 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#7ee8a8]" />
                    <span>Add to Playlist</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
