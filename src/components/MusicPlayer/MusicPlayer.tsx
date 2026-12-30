import React from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Volume2,
  VolumeX,
  Maximize2,
  Mic2,
  ListMusic,
  Loader2,
  VideoOff,
  ListPlus,
} from 'lucide-react';
import { usePlayer } from '../../store/playerContext';
import { useLibrary } from '../../store/libraryContext';
import { Song } from '../../types';
import heroFallback from '../../assets/images/hero_music_studio_1798641929572.jpg';

interface MusicPlayerProps {
  onOpenAddToPlaylist?: (song: Song) => void;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({ onOpenAddToPlaylist }) => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    repeatMode,
    shuffle,
    isLoading,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    setIsFullscreen,
    isLyricsOpen,
    setIsLyricsOpen,
    isQueueOpen,
    setIsQueueOpen,
    stopCurrentPlayback,
  } = usePlayer();

  const { isFavorite, toggleFavorite } = useLibrary();

  if (!currentSong) return null;

  const liked = isFavorite(currentSong.id);

  const formatTime = (seconds: number) => {
    const safe = Number.isFinite(seconds) && seconds >= 0 ? seconds : 0;
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <>
      {/* Mobile Mini Player (< md) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[64px] bg-[#162832]/92 backdrop-blur-2xl border-t border-white/15 px-3.5 flex items-center justify-between gap-3 select-none">
        <div
          className="absolute -top-[1px] left-0 right-0 h-[2px] bg-white/15 cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            seek(pct * duration);
          }}
        >
          <div className="h-full bg-white transition-all duration-100" style={{ width: `${progressPercent}%` }} />
        </div>

        <div
          onClick={() => setIsFullscreen(true)}
          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
        >
          <img
            src={currentSong.album.artwork || heroFallback}
            alt={currentSong.title}
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (e.currentTarget.src !== heroFallback) e.currentTarget.src = heroFallback;
            }}
            className="w-10 h-10 rounded-lg object-cover shrink-0 bg-slate-800/60"
          />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-white truncate">{currentSong.title}</p>
            <p className="text-[11px] text-white/60 truncate">{currentSong.artist.name}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => toggleFavorite(currentSong)}
            className={`p-2 rounded-lg transition ${liked ? 'text-rose-400' : 'text-white/60'}`}
            title={liked ? 'Unlike' : 'Like'}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-rose-400' : ''}`} />
          </button>

          <button
            onClick={togglePlay}
            className="w-9 h-9 rounded-full bg-white text-[#14252e] flex items-center justify-center shadow-md active:scale-95 transition"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current translate-x-[1px]" />
            )}
          </button>

          <button onClick={next} className="p-2 text-white/75 hover:text-white transition" title="Next">
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
        </div>
      </div>

      {/* Desktop Docked Floating Player Pill (>= md) */}
      <div className="hidden md:block shrink-0 px-4 lg:px-7 pb-4 pt-2 select-none">
        <div className="apple-glass-player rounded-[22px] px-5 pt-3 pb-2.5">
          {/* Controls Row */}
          <div className="flex items-center justify-between gap-4">
            {/* Left Actions: Heart, Add to Playlist, Lyrics, Queue, Close YouTube */}
            <div className="flex items-center gap-1.5 w-[28%] min-w-[160px]">
              <button
                onClick={() => toggleFavorite(currentSong)}
                className={`p-1.5 rounded-lg transition ${
                  liked ? 'text-rose-400' : 'text-white/65 hover:text-white'
                }`}
                title={liked ? 'Unlike' : 'Like'}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-rose-400' : ''}`} />
              </button>

              {onOpenAddToPlaylist && (
                <button
                  onClick={() => onOpenAddToPlaylist(currentSong)}
                  className="p-1.5 rounded-lg text-white/65 hover:text-white transition"
                  title="Tambah ke Playlist"
                >
                  <ListPlus className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={() => setIsLyricsOpen(!isLyricsOpen)}
                className={`p-1.5 rounded-lg transition ${
                  isLyricsOpen ? 'text-[#7ee8a8] bg-white/10' : 'text-white/65 hover:text-white'
                }`}
                title="Lyrics"
              >
                <Mic2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsQueueOpen(!isQueueOpen)}
                className={`p-1.5 rounded-lg transition ${
                  isQueueOpen ? 'text-[#7ee8a8] bg-white/10' : 'text-white/65 hover:text-white'
                }`}
                title="Queue"
              >
                <ListMusic className="w-4 h-4" />
              </button>

              {currentSong.source === 'youtube-music' && (
                <button
                  onClick={stopCurrentPlayback}
                  className="p-1.5 rounded-lg text-rose-300 hover:bg-rose-500/20 transition"
                  title="Tutup video & hentikan pemutaran YouTube"
                >
                  <VideoOff className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Center Transport Controls */}
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={toggleShuffle}
                className={`p-1.5 rounded-lg transition ${
                  shuffle ? 'text-[#7ee8a8]' : 'text-white/65 hover:text-white'
                }`}
                title="Shuffle"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={previous}
                className="p-1.5 text-white/80 hover:text-white active:scale-95 transition"
                title="Previous"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>

              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-white text-[#14252e] flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                )}
              </button>

              <button
                onClick={next}
                className="p-1.5 text-white/80 hover:text-white active:scale-95 transition"
                title="Next"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>

              <button
                onClick={toggleRepeat}
                className={`p-1.5 rounded-lg transition ${
                  repeatMode !== 'off' ? 'text-[#7ee8a8]' : 'text-white/65 hover:text-white'
                }`}
                title={`Repeat: ${repeatMode}`}
              >
                {repeatMode === 'one' ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Right: Volume & Fullscreen */}
            <div className="flex items-center justify-end gap-2 w-[28%] min-w-[140px]">
              <button
                onClick={toggleMute}
                className="text-white/65 hover:text-white transition p-1"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-300" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <div className="relative flex items-center w-20 lg:w-24">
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

              <button
                onClick={() => setIsFullscreen(true)}
                className="text-white/60 hover:text-white transition p-1.5 rounded-lg"
                title="Fullscreen Player"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom Scrubber Timeline */}
          <div className="mt-2.5 flex items-center gap-3">
            <span className="text-[11px] tabular-nums font-mono text-white/65 w-9 text-right shrink-0">
              {formatTime(currentTime)}
            </span>

            <div className="relative flex-1 flex items-center">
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

            <span className="text-[11px] tabular-nums font-mono text-white/65 w-9 shrink-0">
              {formatTime(duration)}
            </span>
          </div>
        </div>
      </div>
    </>
  );
};
