import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Subtitles,
  Loader2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { usePlayer } from '../../store/playerContext';
import { lyricsService } from '../../services/lyricsService';
import { getLineWindow, getLineWordTimings, useSmoothTime } from './useSmoothTime';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

interface KineticLineProps {
  text: string;
  start: number;
  end: number;
  smoothTime: number;
  isPlaying: boolean;
}

/**
 * Renders the currently active lyric line with smooth word-by-word kinetic lift,
 * luminous gradient sweep, and breathing micro-scale (Apple Music Sing feel).
 */
const KineticActiveLine: React.FC<KineticLineProps> = ({
  text,
  start,
  end,
  smoothTime,
  isPlaying,
}) => {
  const words = useMemo(() => getLineWordTimings(text, start, end), [text, start, end]);

  return (
    <p className="flex flex-wrap items-baseline gap-x-[0.28em] gap-y-1 text-[28px] sm:text-[38px] lg:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.22]">
      {words.map((item, wIdx) => {
        const span = Math.max(0.12, item.end - item.start);
        const progress = Math.max(0, Math.min(1, (smoothTime - item.start) / span));
        const pct = Math.round(progress * 100);
        const isCurrentWord = progress > 0 && progress < 1;
        const isSung = progress >= 1;

        return (
          <motion.span
            key={`${wIdx}-${item.word}`}
            initial={{ opacity: 0.35, y: 12, scale: 0.94, filter: 'blur(4px)' }}
            animate={{
              opacity: 1,
              y: isCurrentWord && isPlaying ? -3 : isSung ? -1 : 0,
              scale: isCurrentWord && isPlaying ? 1.05 : 1,
              filter: 'blur(0px)',
            }}
            transition={{
              opacity: { duration: 0.35, delay: Math.min(wIdx * 0.035, 0.28), ease: [0.22, 1, 0.36, 1] },
              filter: { duration: 0.38, delay: Math.min(wIdx * 0.035, 0.28), ease: [0.22, 1, 0.36, 1] },
              y: { type: 'spring', stiffness: 360, damping: 24, mass: 0.7 },
              scale: { type: 'spring', stiffness: 380, damping: 22, mass: 0.7 },
            }}
            className="inline-block bg-clip-text text-transparent will-change-transform"
            style={{
              backgroundImage: `linear-gradient(95deg, #ffffff 0%, #c8ffe0 ${Math.max(
                0,
                pct - 8
              )}%, #80f0ae ${pct}%, rgba(255,255,255,0.34) ${Math.min(
                100,
                pct + 18
              )}%, rgba(255,255,255,0.28) 100%)`,
              textShadow:
                isCurrentWord || isSung
                  ? '0 0 26px rgba(126, 232, 168, 0.28)'
                  : 'none',
            }}
          >
            {item.word}
          </motion.span>
        );
      })}
    </p>
  );
};

export const LyricsView: React.FC = () => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    seek,
    togglePlay,
    previous,
    next,
    isLyricsOpen,
    setIsLyricsOpen,
    activeLyrics,
    isLoadingLyrics,
  } = usePlayer();

  const totalDuration = duration || currentSong?.duration || 0;
  const smoothTime = useSmoothTime(currentTime, isPlaying && isLyricsOpen, totalDuration);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const userScrollTimerRef = useRef<number | null>(null);
  const [isUserScrolling, setIsUserScrolling] = useState(false);

  const isYouTubeActive = Boolean(
    currentSong?.source === 'youtube-music' && currentSong?.youtubeVideoId
  );
  const lines = activeLyrics?.lines || [];
  const isSynced = activeLyrics?.isSynced ?? false;
  const activeIndex = isSynced ? lyricsService.getActiveIndex(lines, smoothTime) : -1;

  // Smooth spring scroll centering — pauses briefly if user scrolls manually
  useEffect(() => {
    if (!isLyricsOpen || isUserScrolling) return;
    const viewport = viewportRef.current;
    const el = activeIndex >= 0 ? lineRefs.current[activeIndex] : null;
    if (!viewport || !el) return;

    // Position active line around 40% from top (classic Apple Music reading sweet spot)
    const targetTop = el.offsetTop - viewport.clientHeight * 0.38 + el.clientHeight / 2;
    viewport.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeIndex, isLyricsOpen, isUserScrolling]);

  const handleManualScrollIntent = () => {
    if (!isSynced) return;
    setIsUserScrolling(true);
    if (userScrollTimerRef.current) {
      window.clearTimeout(userScrollTimerRef.current);
    }
    userScrollTimerRef.current = window.setTimeout(() => {
      setIsUserScrolling(false);
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (userScrollTimerRef.current) {
        window.clearTimeout(userScrollTimerRef.current);
      }
    };
  }, []);

  const progressRatio =
    totalDuration > 0 ? Math.max(0, Math.min(1, smoothTime / totalDuration)) : 0;

  return (
    <AnimatePresence>
      {isLyricsOpen && (
        <motion.div
          key="lyrics-overlay"
          initial={{ opacity: 0, scale: 1.03, filter: 'blur(12px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.985, filter: 'blur(10px)' }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 bg-[#091218]/92 backdrop-blur-3xl flex flex-col overflow-hidden"
        >
          {/* Living Liquid Aurora Artwork Backdrop */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
            {currentSong?.album?.artwork && (
              <>
                <div
                  className="absolute -top-[20%] -left-[15%] w-[75vw] h-[75vw] rounded-full opacity-35 blur-[110px] aurora-orb-a"
                  style={{
                    backgroundImage: `url(${currentSong.album.artwork})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
                <div
                  className="absolute -bottom-[25%] -right-[15%] w-[70vw] h-[70vw] rounded-full opacity-30 blur-[120px] aurora-orb-b"
                  style={{
                    backgroundImage: `url(${currentSong.album.artwork})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
              </>
            )}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(5,10,14,0.68)_100%)]" />
          </div>

          {/* Minimal Floating Top Bar */}
          <div className="relative z-20 flex items-center justify-between px-6 sm:px-10 pt-5 pb-3 shrink-0">
            <div className="flex items-center gap-2.5 text-xs font-medium text-white/65">
              <Subtitles className="w-4 h-4 text-[#7ee8a8]" />
              <span>
                {activeLyrics?.source === 'youtube-captions' && activeLyrics.language
                  ? `Subtitle YouTube · ${activeLyrics.language.toUpperCase()}${
                      activeLyrics.isAutoGenerated ? ' (Auto)' : ''
                    }`
                  : activeLyrics?.source === 'lrclib'
                  ? activeLyrics.isSynced
                    ? 'Lirik Sinkron · LRCLIB'
                    : 'Lirik · LRCLIB'
                  : 'Lirik Subtitle'}
              </span>
            </div>

            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsLyricsOpen(false)}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/85 hover:text-white flex items-center justify-center backdrop-blur-xl transition-colors"
              title="Tutup lirik"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>

          {/* Main Editorial Stage: Glossy Album Cover + Flowing Kinetic Lyrics */}
          <div className="relative z-10 flex-1 min-h-0 w-full max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-14 flex flex-col lg:flex-row items-stretch gap-8 lg:gap-14">
            {/* Left Artwork & Minimal Controls Column (Desktop) */}
            {currentSong && (
              <div className="hidden lg:flex flex-col justify-center w-[310px] xl:w-[350px] shrink-0 space-y-6 pb-8">
                <motion.div
                  animate={{
                    scale: isPlaying ? 1 : 0.93,
                    boxShadow: isPlaying
                      ? '0 32px 80px rgba(0, 0, 0, 0.55), 0 0 60px rgba(126, 232, 168, 0.14)'
                      : '0 18px 45px rgba(0, 0, 0, 0.42)',
                  }}
                  transition={{ type: 'spring', stiffness: 180, damping: 22 }}
                  className="relative aspect-square w-full rounded-[28px] overflow-hidden border border-white/18 bg-black/30"
                >
                  <img
                    src={currentSong.album.artwork}
                    alt={currentSong.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/10 pointer-events-none" />
                </motion.div>

                <div className="space-y-4">
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold tracking-tight text-white truncate">
                      {currentSong.title}
                    </h2>
                    <p className="text-sm text-white/60 truncate mt-0.5">
                      {currentSong.artist.name}
                    </p>
                  </div>

                  {/* Ultra-slim Scrubber */}
                  <div className="space-y-1.5">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, totalDuration)}
                      step={0.1}
                      value={Math.min(smoothTime, Math.max(1, totalDuration))}
                      onChange={(e) => seek(Number(e.target.value))}
                      className="music-slider w-full"
                      style={{
                        background: `linear-gradient(to right, rgba(255,255,255,0.92) ${
                          progressRatio * 100
                        }%, rgba(255,255,255,0.22) ${progressRatio * 100}%)`,
                      }}
                    />
                    <div className="flex items-center justify-between text-[11px] font-medium tabular-nums text-white/50">
                      <span>{formatTime(smoothTime)}</span>
                      <span>-{formatTime(Math.max(0, totalDuration - smoothTime))}</span>
                    </div>
                  </div>

                  {/* Minimal Transport Controls */}
                  <div className="flex items-center justify-center gap-6 pt-1">
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      onClick={previous}
                      className="text-white/70 hover:text-white transition"
                      title="Sebelumnya"
                    >
                      <SkipBack className="w-6 h-6 fill-current" />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={togglePlay}
                      className="w-14 h-14 rounded-full bg-white text-[#0b171f] flex items-center justify-center shadow-[0_12px_36px_rgba(255,255,255,0.2)]"
                      title={isPlaying ? 'Jeda' : 'Putar'}
                    >
                      {isPlaying ? (
                        <Pause className="w-6 h-6 fill-current" />
                      ) : (
                        <Play className="w-6 h-6 fill-current translate-x-[1.5px]" />
                      )}
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      onClick={next}
                      className="text-white/70 hover:text-white transition"
                      title="Berikutnya"
                    >
                      <SkipForward className="w-6 h-6 fill-current" />
                    </motion.button>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile Compact Track Strip */}
            {currentSong && (
              <div className="flex lg:hidden items-center justify-between gap-3 pt-1 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={currentSong.album.artwork}
                    alt={currentSong.title}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{currentSong.title}</p>
                    <p className="text-xs text-white/60 truncate">{currentSong.artist.name}</p>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={togglePlay}
                  className="w-10 h-10 rounded-full bg-white text-[#0b171f] flex items-center justify-center shrink-0"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                  )}
                </motion.button>
              </div>
            )}

            {/* Right Column: Kinetic Flowing Lyrics Viewport */}
            <div
              ref={viewportRef}
              onWheel={handleManualScrollIntent}
              onTouchMove={handleManualScrollIntent}
              className="relative flex-1 min-h-0 overflow-y-auto scrollbar-none lyrics-mask-fade py-[34vh] pr-2 select-none"
            >
              {!isYouTubeActive ? (
                <div className="py-12 text-white/55 space-y-2 text-center lg:text-left">
                  <Subtitles className="w-10 h-10 opacity-40 mx-auto lg:mx-0" />
                  <p className="text-base font-semibold text-white/85">
                    Subtitle hanya tersedia untuk lagu YouTube.
                  </p>
                  <p className="text-sm text-white/45">
                    Putar lagu dari YouTube untuk menampilkan animasi lirik sinkron.
                  </p>
                </div>
              ) : isLoadingLyrics ? (
                <div className="py-16 text-white/65 flex items-center justify-center lg:justify-start gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-[#7ee8a8]" />
                  <p className="text-base font-medium">Menyiapkan lirik sinkron...</p>
                </div>
              ) : lines.length === 0 ? (
                <div className="py-12 text-white/55 space-y-2 text-center lg:text-left">
                  <Subtitles className="w-10 h-10 opacity-40 mx-auto lg:mx-0" />
                  <p className="text-base font-semibold text-white/85">
                    Lirik belum ditemukan untuk lagu ini.
                  </p>
                  <p className="text-sm text-white/45">
                    Anda masih dapat mengaktifkan subtitle lewat tombol CC di pemutar video.
                  </p>
                </div>
              ) : (
                <div className="space-y-6 sm:space-y-7">
                  {lines.map((line, idx) => {
                    const isActive = idx === activeIndex;
                    const distance = activeIndex >= 0 ? Math.abs(idx - activeIndex) : 0;
                    const signedDist = activeIndex >= 0 ? idx - activeIndex : 0;
                    const windowTiming = getLineWindow(lines, idx, totalDuration);

                    // Cascade physical parallax: upcoming lines glide smoothly upward as active line advances
                    const targetOpacity = isActive
                      ? 1
                      : !isSynced
                      ? 0.78
                      : isUserScrolling
                      ? 0.72
                      : distance === 1
                      ? signedDist < 0
                        ? 0.34
                        : 0.56
                      : distance === 2
                      ? 0.28
                      : distance === 3
                      ? 0.16
                      : 0.09;

                    const targetBlur =
                      isActive || !isSynced || isUserScrolling
                        ? 0
                        : distance === 1
                        ? 1.1
                        : distance === 2
                        ? 2.4
                        : distance === 3
                        ? 3.8
                        : 5;

                    const targetScale = isActive
                      ? 1
                      : !isSynced
                      ? 0.96
                      : distance === 1
                      ? 0.94
                      : distance === 2
                      ? 0.91
                      : 0.88;

                    const targetY =
                      !isSynced || isActive
                        ? 0
                        : signedDist > 0
                        ? Math.min(signedDist * 5, 18)
                        : Math.max(signedDist * 4, -14);

                    // Stagger neighboring lines slightly so the transition ripples like liquid
                    const rippleDelay = isActive
                      ? 0
                      : Math.min(distance * 0.035, 0.14);

                    return (
                      <motion.button
                        key={`${line.time}-${idx}`}
                        type="button"
                        ref={(el) => {
                          lineRefs.current[idx] = el;
                        }}
                        onClick={() => {
                          if (!isSynced) return;
                          setIsUserScrolling(false);
                          seek(line.time);
                        }}
                        initial={false}
                        animate={{
                          opacity: targetOpacity,
                          scale: targetScale,
                          y: targetY,
                          filter: `blur(${targetBlur}px)`,
                        }}
                        whileHover={{
                          opacity: isActive ? 1 : 0.92,
                          filter: 'blur(0px)',
                          x: isActive ? 0 : 6,
                        }}
                        transition={{
                          opacity: { duration: 0.45, delay: rippleDelay, ease: [0.22, 1, 0.36, 1] },
                          filter: { duration: 0.48, delay: rippleDelay, ease: [0.22, 1, 0.36, 1] },
                          scale: {
                            type: 'spring',
                            stiffness: 210,
                            damping: 24,
                            mass: 0.8,
                            delay: rippleDelay,
                          },
                          y: {
                            type: 'spring',
                            stiffness: 190,
                            damping: 22,
                            mass: 0.85,
                            delay: rippleDelay,
                          },
                          x: { type: 'spring', stiffness: 320, damping: 24 },
                        }}
                        className="block w-full text-left origin-left cursor-pointer focus-visible:outline-none py-1"
                      >
                        {isActive ? (
                          <KineticActiveLine
                            key={`k-${activeIndex}-${line.time}`}
                            text={line.text}
                            start={windowTiming.start}
                            end={windowTiming.end}
                            smoothTime={smoothTime}
                            isPlaying={isPlaying}
                          />
                        ) : (
                          <p className="text-[24px] sm:text-[31px] lg:text-[34px] font-bold tracking-[-0.02em] leading-[1.24] text-white">
                            {line.text}
                          </p>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
