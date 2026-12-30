import React from 'react';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Download,
  Check,
  Volume2,
  VolumeX,
  Mic2,
  ListMusic,
  ListPlus,
  Disc,
} from 'lucide-react';
import { usePlayer } from '../../store/playerContext';
import { useLibrary } from '../../store/libraryContext';
import { Song } from '../../types';

interface FullscreenPlayerProps {
  onOpenAddToPlaylist?: (song: Song) => void;
}

export const FullscreenPlayer: React.FC<FullscreenPlayerProps> = ({ onOpenAddToPlaylist }) => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    repeatMode,
    shuffle,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    isFullscreen,
    setIsFullscreen,
    isLyricsOpen,
    setIsLyricsOpen,
    isQueueOpen,
    setIsQueueOpen,
  } = usePlayer();

  const { isFavorite, toggleFavorite, isDownloaded, downloadSong, removeDownload } = useLibrary();

  if (!isFullscreen || !currentSong) return null;

  const liked = isFavorite(currentSong.id);
  const downloaded = isDownloaded(currentSong.id);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#14262f]/90 backdrop-blur-3xl text-white flex flex-col justify-between p-6 sm:p-10 select-none overflow-hidden animate-in fade-in zoom-in-95 duration-200">
      {/* Blurred artwork dynamic backdrop */}
      <div
        className="absolute inset-0 opacity-25 blur-[130px] pointer-events-none scale-150 transform"
        style={{
          backgroundImage: `url(${currentSong.album.artwork})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-white/12 flex items-center justify-center text-[#7ee8a8]">
            <Disc className={`w-4 h-4 ${isPlaying ? 'animate-vinyl-spin' : ''}`} />
          </div>
          <div>
            <span className="text-[11px] font-medium text-white/60">Playing From</span>
            <p className="text-xs font-semibold text-white truncate max-w-[200px] sm:max-w-md">
              {currentSong.album.title}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsFullscreen(false)}
          className="p-2.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/15 text-white/80 hover:text-white transition"
          title="Minimize player"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Center Artwork & Info */}
      <div className="relative z-10 flex flex-col items-center my-auto max-w-md mx-auto w-full">
        {/* Large Album Artwork */}
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-3xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-white/20 mb-8 bg-slate-800/60">
          <img
            src={currentSong.album.artwork}
            alt={currentSong.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Track Title, Artist, & Actions */}
        <div className="w-full flex items-center justify-between gap-4 mb-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white truncate tracking-tight">
              {currentSong.title}
            </h1>
            <p className="text-sm text-white/65 truncate mt-0.5">{currentSong.artist.name}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => toggleFavorite(currentSong)}
              className={`p-2.5 rounded-full border transition ${
                liked
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-400'
                  : 'border-white/15 bg-white/10 text-white/70 hover:text-white'
              }`}
              title={liked ? 'Unlike' : 'Like'}
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-rose-400' : ''}`} />
            </button>

            {onOpenAddToPlaylist && (
              <button
                onClick={() => onOpenAddToPlaylist(currentSong)}
                className="p-2.5 rounded-full border border-white/15 bg-white/10 text-white/70 hover:text-[#7ee8a8] transition"
                title="Tambah ke Playlist"
              >
                <ListPlus className="w-4 h-4" />
              </button>
            )}

            {currentSong.canDownload && currentSong.source !== 'youtube-music' && (
              <button
                onClick={() => (downloaded ? removeDownload(currentSong.id) : downloadSong(currentSong))}
                className={`p-2.5 rounded-full border transition ${
                  downloaded
                    ? 'border-[#7ee8a8]/40 bg-[#7ee8a8]/15 text-[#7ee8a8]'
                    : 'border-white/15 bg-white/10 text-white/70 hover:text-white'
                }`}
                title={downloaded ? 'Downloaded' : 'Download Offline'}
              >
                {downloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Seeker / Progress Bar */}
        <div className="w-full space-y-2">
          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={(e) => seek(parseFloat(e.target.value))}
              className="music-slider w-full z-20"
            />
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-white pointer-events-none z-10"
              style={{ width: `${progressPercent}%` }}
            />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-white/25 pointer-events-none" />
          </div>

          <div className="flex items-center justify-between text-xs tabular-nums font-mono text-white/60">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Primary Controls */}
        <div className="w-full flex items-center justify-between mt-6 px-2">
          <button
            onClick={toggleShuffle}
            className={`p-2.5 rounded-full transition ${
              shuffle ? 'text-[#7ee8a8] bg-white/12' : 'text-white/60 hover:text-white'
            }`}
            title="Shuffle"
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <button
            onClick={previous}
            className="p-3 text-white/80 hover:text-white active:scale-95 transition"
            title="Previous"
          >
            <SkipBack className="w-7 h-7 fill-current" />
          </button>

          <button
            onClick={togglePlay}
            className="h-16 w-16 rounded-full bg-white text-[#14252e] flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 fill-current" />
            ) : (
              <Play className="w-7 h-7 fill-current translate-x-[1.5px]" />
            )}
          </button>

          <button
            onClick={next}
            className="p-3 text-white/80 hover:text-white active:scale-95 transition"
            title="Next"
          >
            <SkipForward className="w-7 h-7 fill-current" />
          </button>

          <button
            onClick={toggleRepeat}
            className={`p-2.5 rounded-full transition ${
              repeatMode !== 'off' ? 'text-[#7ee8a8] bg-white/12' : 'text-white/60 hover:text-white'
            }`}
            title={`Repeat: ${repeatMode}`}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Bottom Features Bar */}
      <div className="relative z-10 flex items-center justify-between max-w-md mx-auto w-full pt-4 border-t border-white/15">
        <div className="flex items-center gap-2">
          <button onClick={toggleMute} className="text-white/65 hover:text-white transition">
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <div className="relative flex items-center w-24">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="music-slider w-full z-20"
            />
            <div
              className="absolute left-0 top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-white pointer-events-none z-10"
              style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
            />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-white/25 pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsLyricsOpen(!isLyricsOpen)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-medium transition ${
              isLyricsOpen
                ? 'border-[#7ee8a8]/40 bg-[#7ee8a8]/20 text-[#7ee8a8]'
                : 'border-white/15 bg-white/10 text-white/75 hover:text-white'
            }`}
          >
            <Mic2 className="w-3.5 h-3.5" />
            <span>Lyrics</span>
          </button>

          <button
            onClick={() => setIsQueueOpen(!isQueueOpen)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-medium transition ${
              isQueueOpen
                ? 'border-[#7ee8a8]/40 bg-[#7ee8a8]/20 text-[#7ee8a8]'
                : 'border-white/15 bg-white/10 text-white/75 hover:text-white'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            <span>Queue</span>
          </button>
        </div>
      </div>
    </div>
  );
};
