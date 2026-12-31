import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import { Play, Pause, BadgeCheck, MoreHorizontal, Music2, Maximize2, Loader2, Subtitles } from 'lucide-react';
import { Artist, Song } from '../../types';
import { musicService } from '../../services/musicService';
import { lyricsService } from '../../services/lyricsService';
import { getLineWindow, getLineWordTimings, useSmoothTime } from '../Lyrics/useSmoothTime';
import { usePlayer } from '../../store/playerContext';
import { NavView } from '../Sidebar/Sidebar';
import { VideoSlotRect } from '../YouTubePlayer/YouTubeEmbedPlayer';
import heroFallback from '../../assets/images/hero_music_studio_1798641929572.jpg';

const CompactKineticLine: React.FC<{
  text: string;
  start: number;
  end: number;
  smoothTime: number;
  isPlaying: boolean;
}> = ({ text, start, end, smoothTime, isPlaying }) => {
  const words = useMemo(() => getLineWordTimings(text, start, end), [text, start, end]);
  return (
    <p className="flex flex-wrap items-baseline gap-x-[0.26em] text-[14px] font-extrabold leading-snug tracking-[-0.01em]">
      {words.map((item, wIdx) => {
        const span = Math.max(0.12, item.end - item.start);
        const progress = Math.max(0, Math.min(1, (smoothTime - item.start) / span));
        const isCurrent = progress > 0 && progress < 1;
        const pct = Math.round(progress * 100);
        return (
          <motion.span
            key={`${wIdx}-${item.word}`}
            initial={{ opacity: 0.35, y: 6, scale: 0.95 }}
            animate={{
              opacity: 1,
              y: isCurrent && isPlaying ? -1.5 : 0,
              scale: isCurrent && isPlaying ? 1.04 : 1,
            }}
            transition={{
              opacity: { duration: 0.28, delay: Math.min(wIdx * 0.03, 0.22) },
              y: { type: 'spring', stiffness: 360, damping: 24 },
              scale: { type: 'spring', stiffness: 380, damping: 22 },
            }}
            className="inline-block bg-clip-text text-transparent"
            style={{
              backgroundImage: `linear-gradient(95deg, #04130b 0%, #072214 ${pct}%, rgba(7,28,17,0.36) ${Math.min(
                100,
                pct + 20
              )}%, rgba(7,28,17,0.32) 100%)`,
            }}
          >
            {item.word}
          </motion.span>
        );
      })}
    </p>
  );
};

interface RightPanelProps {
  onNavigate: (view: NavView, param?: string) => void;
  onVideoSlotChange?: (rect: VideoSlotRect | null) => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({ onNavigate, onVideoSlotChange }) => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    playSong,
    togglePlay,
    seek,
    setIsLyricsOpen,
    activeLyrics,
    isLoadingLyrics,
  } = usePlayer();
  const [recommended, setRecommended] = useState<Song | null>(null);
  const [topArtists, setTopArtists] = useState<Artist[]>([]);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lyricsScrollRef = useRef<HTMLDivElement | null>(null);
  const asideRef = useRef<HTMLElement | null>(null);
  const videoSlotRef = useRef<HTMLDivElement | null>(null);

  const isYouTubeActive = Boolean(
    currentSong?.source === 'youtube-music' && currentSong?.youtubeVideoId
  );

  // Measure the reserved top-right video slot so the single official YouTube iframe sits cleanly inside it
  useEffect(() => {
    if (!onVideoSlotChange) return;

    if (!isYouTubeActive) {
      onVideoSlotChange(null);
      return;
    }

    const updateRect = () => {
      const el = videoSlotRef.current;
      if (!el) {
        onVideoSlotChange(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) {
        onVideoSlotChange(null);
        return;
      }
      onVideoSlotChange({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    };

    updateRect();
    const rafId = requestAnimationFrame(updateRect);

    const resizeObserver = new ResizeObserver(updateRect);
    if (videoSlotRef.current) resizeObserver.observe(videoSlotRef.current);
    if (asideRef.current) resizeObserver.observe(asideRef.current);

    window.addEventListener('resize', updateRect);
    const asideEl = asideRef.current;
    asideEl?.addEventListener('scroll', updateRect, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateRect);
      asideEl?.removeEventListener('scroll', updateRect);
    };
  }, [isYouTubeActive, onVideoSlotChange]);

  useEffect(() => {
    return () => {
      onVideoSlotChange?.(null);
    };
  }, [onVideoSlotChange]);

  useEffect(() => {
    let mounted = true;
    const loadPanelData = async () => {
      try {
        const [trending, artists] = await Promise.all([
          musicService.getAudiusTrending(4, 0, 'All'),
          musicService.getTopArtists(),
        ]);
        if (!mounted) return;
        if (trending.length > 0) {
          setRecommended(trending[0]);
        } else {
          const popular = await musicService.getPopularSongs();
          if (mounted && popular.length > 0) setRecommended(popular[0]);
        }
        setTopArtists(artists.slice(0, 4));
      } catch {
        // leave empty gracefully
      }
    };
    loadPanelData();
    return () => {
      mounted = false;
    };
  }, []);

  const lines = activeLyrics?.lines || [];
  const isSynced = activeLyrics?.isSynced ?? false;
  const totalDuration = currentSong?.duration || 0;
  const smoothTime = useSmoothTime(currentTime, isPlaying && isYouTubeActive && isSynced, totalDuration);
  const activeIndex = isSynced ? lyricsService.getActiveIndex(lines, smoothTime) : -1;

  useEffect(() => {
    const container = lyricsScrollRef.current;
    const activeEl = activeIndex >= 0 ? lineRefs.current[activeIndex] : null;
    if (!container || !activeEl) return;

    const targetTop =
      activeEl.offsetTop - container.clientHeight * 0.42 + activeEl.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeIndex]);

  const isRecPlaying = recommended && currentSong?.id === recommended.id && isPlaying;

  const subtitleLabel =
    activeLyrics?.source === 'youtube-captions'
      ? activeLyrics.language
        ? `Subtitle YT · ${activeLyrics.language.toUpperCase()}${activeLyrics.isAutoGenerated ? ' (Auto)' : ''}`
        : 'Subtitle YouTube'
      : activeLyrics?.source === 'lrclib'
      ? activeLyrics.isSynced
        ? 'Lirik Sinkron · LRCLIB'
        : 'Lirik · LRCLIB'
      : 'Subtitle YouTube';

  return (
    <aside
      ref={asideRef}
      className={`hidden lg:flex flex-col w-[290px] xl:w-[320px] shrink-0 apple-glass-right p-4 xl:p-5 gap-4 h-full scrollbar-none select-none ${
        isYouTubeActive ? 'overflow-hidden' : 'overflow-y-auto'
      }`}
    >
      {/* Top Slot: Official YouTube Video when playing YouTube */}
      {isYouTubeActive ? (
        <section className="shrink-0 space-y-2">
          <div
            ref={videoSlotRef}
            className="w-full rounded-[18px] overflow-hidden border border-white/15 bg-black/30"
          >
            <div className="h-[34px] w-full" />
            <div className="w-full aspect-video" />
          </div>
        </section>
      ) : (
        <>
          {/* Recommended */}
          <section className="space-y-2.5 shrink-0">
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-semibold tracking-tight text-white/95">Recommended</h3>
              <button
                onClick={() => onNavigate('search')}
                className="text-[11px] font-medium text-white/55 hover:text-white transition whitespace-nowrap"
              >
                See more
              </button>
            </div>

            {recommended ? (
              <div
                onClick={() =>
                  currentSong?.id === recommended.id ? togglePlay() : playSong(recommended)
                }
                className="group flex items-center gap-3 p-2.5 rounded-2xl bg-[#1f3844]/45 hover:bg-[#1f3844]/65 border border-white/15 backdrop-blur-md transition cursor-pointer"
              >
                <img
                  src={recommended.album.artwork || heroFallback}
                  alt={recommended.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== heroFallback) e.currentTarget.src = heroFallback;
                  }}
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-800/60"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-white truncate">{recommended.title}</p>
                  <p className="text-[11px] text-white/60 truncate mt-0.5">{recommended.artist.name}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (currentSong?.id === recommended.id) togglePlay();
                    else playSong(recommended);
                  }}
                  className="w-9 h-9 rounded-full bg-white text-[#14252e] flex items-center justify-center shrink-0 shadow-md hover:scale-105 active:scale-95 transition"
                  title={isRecPlaying ? 'Pause' : 'Play'}
                >
                  {isRecPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                  )}
                </button>
              </div>
            ) : (
              <div className="h-[68px] rounded-2xl bg-white/10 animate-pulse" />
            )}
          </section>

          {/* Top Artists */}
          <section className="space-y-2.5 shrink-0">
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-semibold tracking-tight text-white/95">Top Artists</h3>
              <button
                onClick={() => onNavigate('search')}
                className="text-[11px] font-medium text-white/55 hover:text-white transition whitespace-nowrap"
              >
                See more
              </button>
            </div>

            <div className="space-y-2">
              {topArtists.map((artist) => (
                <button
                  key={artist.id}
                  onClick={() => onNavigate('artist', artist.id)}
                  className="w-full flex items-center gap-3 p-1.5 -mx-1.5 rounded-xl hover:bg-white/10 transition text-left group"
                >
                  <img
                    src={artist.avatar || heroFallback}
                    alt={artist.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (e.currentTarget.src !== heroFallback) e.currentTarget.src = heroFallback;
                    }}
                    className="w-10 h-10 rounded-xl object-cover shrink-0 bg-slate-800/60"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-white flex items-center gap-1 truncate">
                      <span className="truncate">{artist.name}</span>
                      <BadgeCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    </p>
                    <p className="text-[11px] text-white/55 truncate">Curated Artist</p>
                  </div>
                  <MoreHorizontal className="w-4 h-4 text-white/40 group-hover:text-white/80 shrink-0 transition" />
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Synced YouTube Subtitle Lyrics Card — directly below Video */}
      <section className="flex-1 min-h-[210px] apple-glass-lyrics rounded-[22px] p-4 flex flex-col overflow-hidden text-[#0f2419]">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#0f2419]/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {currentSong ? (
              <img
                src={currentSong.album.artwork || heroFallback}
                alt={currentSong.title}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  if (e.currentTarget.src !== heroFallback) e.currentTarget.src = heroFallback;
                }}
                className="w-9 h-9 rounded-lg object-cover shrink-0 shadow-sm"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-[#0f2419]/10 flex items-center justify-center shrink-0">
                <Subtitles className="w-4 h-4 text-[#0f2419]/70" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#0c2015] truncate leading-tight">
                {currentSong ? currentSong.title : 'Lirik Subtitle'}
              </p>
              <p className="text-[11px] text-[#0f2419]/65 truncate leading-tight mt-0.5">
                {isYouTubeActive
                  ? isLoadingLyrics
                    ? 'Memuat subtitle / lirik...'
                    : lines.length > 0
                    ? subtitleLabel
                    : 'Lirik tidak tersedia'
                  : currentSong
                  ? currentSong.artist.name
                  : 'Khusus lagu YouTube'}
              </p>
            </div>
          </div>

          {currentSong && (
            <button
              onClick={() => setIsLyricsOpen(true)}
              className="p-1.5 rounded-lg text-[#0f2419]/60 hover:text-[#0f2419] hover:bg-[#0f2419]/10 transition shrink-0"
              title="Perbesar lirik"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          ref={lyricsScrollRef}
          className="relative flex-1 overflow-y-auto py-6 space-y-3 scrollbar-none lyrics-mask-fade-soft pr-1"
        >
          {!currentSong ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6">
              <Music2 className="w-7 h-7 text-[#0f2419]/35 mb-2" />
              <p className="text-[12px] font-semibold text-[#0f2419]/80">
                Lirik mengikuti subtitle YouTube
              </p>
              <p className="text-[11px] text-[#0f2419]/55 mt-1">
                Putar lagu dari YouTube untuk menampilkan video di atas dan subtitle di sini.
              </p>
            </div>
          ) : !isYouTubeActive ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6">
              <Subtitles className="w-7 h-7 text-[#0f2419]/35 mb-2" />
              <p className="text-[12px] font-semibold text-[#0f2419]/80">
                Subtitle hanya untuk lagu YouTube
              </p>
              <p className="text-[11px] text-[#0f2419]/55 mt-1">
                Lagu yang sedang diputar bukan dari YouTube.
              </p>
            </div>
          ) : isLoadingLyrics ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-[#0f2419]/65" />
              <p className="text-[12px] font-medium text-[#0f2419]/75">
                Mengambil subtitle & lirik sinkron...
              </p>
            </div>
          ) : lines.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6">
              <Subtitles className="w-7 h-7 text-[#0f2419]/35 mb-2" />
              <p className="text-[12px] font-semibold text-[#0f2419]/80">
                Lirik belum ditemukan
              </p>
              <p className="text-[11px] text-[#0f2419]/55 mt-1">
                Cek subtitle langsung di tombol CC pemutar video di atas.
              </p>
            </div>
          ) : (
            lines.map((line, idx) => {
              const isActive = idx === activeIndex;
              const signedDist = activeIndex >= 0 ? idx - activeIndex : 0;
              const distance = activeIndex >= 0 ? Math.abs(signedDist) : 0;
              const windowTiming = getLineWindow(lines, idx, totalDuration);

              const opacityVal = isActive
                ? 1
                : !isSynced
                ? 0.78
                : distance === 1
                ? signedDist < 0
                  ? 0.36
                  : 0.62
                : distance === 2
                ? 0.28
                : 0.16;

              const blurPx = isActive || !isSynced ? 0 : distance === 1 ? 0.5 : distance === 2 ? 1.2 : 1.8;
              const rippleDelay = isActive ? 0 : Math.min(distance * 0.03, 0.1);

              return (
                <motion.div
                  key={`${line.time}-${idx}`}
                  ref={(el) => {
                    lineRefs.current[idx] = el;
                  }}
                  onClick={() => isSynced && seek(line.time)}
                  initial={false}
                  animate={{
                    opacity: opacityVal,
                    scale: isActive ? 1.02 : 0.96,
                    y: !isSynced || isActive ? 0 : signedDist > 0 ? Math.min(signedDist * 3, 10) : Math.max(signedDist * 2, -8),
                    filter: `blur(${blurPx}px)`,
                  }}
                  whileHover={{ opacity: 1, filter: 'blur(0px)', x: isActive ? 0 : 3 }}
                  transition={{
                    opacity: { duration: 0.38, delay: rippleDelay, ease: [0.22, 1, 0.36, 1] },
                    filter: { duration: 0.38, delay: rippleDelay, ease: [0.22, 1, 0.36, 1] },
                    scale: { type: 'spring', stiffness: 220, damping: 24, delay: rippleDelay },
                    y: { type: 'spring', stiffness: 200, damping: 22, delay: rippleDelay },
                    x: { type: 'spring', stiffness: 320, damping: 24 },
                  }}
                  className="px-1 py-1 cursor-pointer origin-left"
                >
                  {isActive ? (
                    <CompactKineticLine
                      key={`rp-k-${activeIndex}-${line.time}`}
                      text={line.text}
                      start={windowTiming.start}
                      end={windowTiming.end}
                      smoothTime={smoothTime}
                      isPlaying={isPlaying}
                    />
                  ) : (
                    <p className="text-[12.5px] font-semibold leading-snug text-[#0b2316]">
                      {line.text}
                    </p>
                  )}
                </motion.div>
              );
            })
          )}
        </div>
      </section>
    </aside>
  );
};
