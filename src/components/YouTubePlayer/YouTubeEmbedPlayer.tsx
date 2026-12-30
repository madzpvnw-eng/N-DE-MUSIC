import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Minimize2, Maximize2, X } from 'lucide-react';
import { usePlayer } from '../../store/playerContext';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<any> | null = null;

function loadYouTubeIframeAPI(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const previousReady = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') previousReady();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API failed to initialize.'));
      }
    };

    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API script.'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export interface VideoSlotRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface YouTubeEmbedPlayerProps {
  slotRect?: VideoSlotRect | null;
}

export const YouTubeEmbedPlayer: React.FC<YouTubeEmbedPlayerProps> = ({ slotRect = null }) => {
  const {
    currentSong,
    volume,
    isMuted,
    registerYouTubeController,
    handleYouTubeStateChange,
    handleYouTubeProgress,
    handleYouTubeError,
    stopCurrentPlayback,
  } = usePlayer();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const readyRef = useRef<boolean>(false);
  const pendingVideoIdRef = useRef<string | null>(null);
  const pendingVolumeRef = useRef<{ volume: number; isMuted: boolean }>({ volume, isMuted });
  const [isCompact, setIsCompact] = useState(false);

  const isYouTubeSong = currentSong?.source === 'youtube-music' && Boolean(currentSong?.youtubeVideoId);
  const videoId =
    isYouTubeSong && currentSong?.youtubeVideoId && VIDEO_ID_REGEX.test(currentSong.youtubeVideoId)
      ? currentSong.youtubeVideoId
      : null;

  useEffect(() => {
    pendingVolumeRef.current = { volume, isMuted };
    if (readyRef.current && playerRef.current) {
      try {
        playerRef.current.setVolume(Math.round(volume * 100));
        if (isMuted) {
          playerRef.current.mute();
        } else {
          playerRef.current.unMute();
        }
      } catch {
        // ignore transient iframe errors
      }
    }
  }, [volume, isMuted]);

  // Register imperative controller for PlayerContext
  useEffect(() => {
    registerYouTubeController({
      loadAndPlay: (id: string) => {
        if (!VIDEO_ID_REGEX.test(id)) return;
        if (readyRef.current && playerRef.current) {
          try {
            playerRef.current.setVolume(Math.round(pendingVolumeRef.current.volume * 100));
            if (pendingVolumeRef.current.isMuted) playerRef.current.mute();
            else playerRef.current.unMute();
            playerRef.current.loadVideoById(id);
            playerRef.current.playVideo();
          } catch {
            pendingVideoIdRef.current = id;
          }
        } else {
          pendingVideoIdRef.current = id;
        }
      },
      play: () => {
        if (readyRef.current && playerRef.current) {
          try {
            playerRef.current.playVideo();
          } catch {
            // ignore
          }
        }
      },
      pause: () => {
        if (readyRef.current && playerRef.current) {
          try {
            playerRef.current.pauseVideo();
          } catch {
            // ignore
          }
        }
      },
      stop: () => {
        pendingVideoIdRef.current = null;
        if (readyRef.current && playerRef.current) {
          try {
            playerRef.current.stopVideo();
          } catch {
            // ignore
          }
        }
      },
      seekTo: (seconds: number) => {
        if (readyRef.current && playerRef.current) {
          try {
            playerRef.current.seekTo(seconds, true);
          } catch {
            // ignore
          }
        }
      },
      setVolume: (vol: number, muted: boolean) => {
        pendingVolumeRef.current = { volume: vol, isMuted: muted };
        if (readyRef.current && playerRef.current) {
          try {
            playerRef.current.setVolume(Math.round(vol * 100));
            if (muted) playerRef.current.mute();
            else playerRef.current.unMute();
          } catch {
            // ignore
          }
        }
      },
    });

    return () => {
      registerYouTubeController(null);
    };
  }, [registerYouTubeController]);

  // Initialize official YouTube IFrame Player once a YouTube track is selected
  useEffect(() => {
    if (!videoId || !containerRef.current) return;
    if (playerRef.current) {
      return;
    }

    let cancelled = false;
    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled || !containerRef.current || playerRef.current) return;

        const targetId = pendingVideoIdRef.current || videoId;
        playerRef.current = new YT.Player(containerRef.current, {
          width: '100%',
          height: '100%',
          videoId: targetId,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            cc_load_policy: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event: any) => {
              if (cancelled) return;
              readyRef.current = true;
              try {
                event.target.setVolume(Math.round(pendingVolumeRef.current.volume * 100));
                if (pendingVolumeRef.current.isMuted) {
                  event.target.mute();
                } else {
                  event.target.unMute();
                }
                const nextId = pendingVideoIdRef.current;
                if (nextId && nextId !== targetId) {
                  event.target.loadVideoById(nextId);
                }
                pendingVideoIdRef.current = null;
                event.target.playVideo();
              } catch {
                // ignore
              }
            },
            onStateChange: (event: any) => {
              if (cancelled) return;
              handleYouTubeStateChange(event.data);
            },
            onError: (event: any) => {
              if (cancelled) return;
              handleYouTubeError(event.data);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) handleYouTubeError(-1);
      });

    return () => {
      cancelled = true;
    };
  }, [videoId, handleYouTubeStateChange, handleYouTubeError]);

  // Destroy player only on full unmount
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
        readyRef.current = false;
      }
    };
  }, []);

  // Poll YouTube progress while a YouTube song is active
  useEffect(() => {
    if (!isYouTubeSong) return;

    const interval = window.setInterval(() => {
      if (!readyRef.current || !playerRef.current) return;
      try {
        const cur = Number(playerRef.current.getCurrentTime?.() || 0);
        const dur = Number(playerRef.current.getDuration?.() || 0);
        handleYouTubeProgress(
          Number.isFinite(cur) ? cur : 0,
          Number.isFinite(dur) ? dur : 0
        );
      } catch {
        // ignore
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isYouTubeSong, handleYouTubeProgress]);

  if (!isYouTubeSong || !videoId) return null;

  const isDockedInRightPanel = Boolean(slotRect && slotRect.width > 40 && slotRect.height > 40);

  return (
    <div
      style={
        isDockedInRightPanel && slotRect
          ? {
              top: `${slotRect.top}px`,
              left: `${slotRect.left}px`,
              width: `${slotRect.width}px`,
              height: `${slotRect.height}px`,
            }
          : undefined
      }
      className={
        isDockedInRightPanel
          ? 'fixed z-[35] flex flex-col rounded-[18px] overflow-hidden border border-white/15 bg-[#122229]/80 backdrop-blur-xl shadow-lg'
          : `fixed right-4 bottom-24 md:bottom-7 z-[40] flex flex-col rounded-2xl overflow-hidden apple-glass-modal transition-[width] duration-200 ${
              isCompact ? 'w-[210px]' : 'w-[270px] sm:w-[310px]'
            }`
      }
    >
      <div className="flex items-center justify-between h-[34px] px-3 bg-black/30 border-b border-white/12 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold text-rose-300 shrink-0">YouTube</span>
          <span className="text-[11px] text-white/75 truncate">{currentSong.title}</span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0 ml-2">
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 rounded text-white/50 hover:text-white transition"
            title="Buka di YouTube"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          {!isDockedInRightPanel && (
            <button
              onClick={() => setIsCompact((prev) => !prev)}
              className="p-1 rounded text-white/50 hover:text-white transition"
              title={isCompact ? 'Perbesar video' : 'Perkecil video'}
            >
              {isCompact ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            onClick={stopCurrentPlayback}
            className="p-1 rounded text-white/50 hover:text-rose-400 transition"
            title="Tutup video (menghentikan pemutaran YouTube)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Visible Official YouTube IFrame Container */}
      <div className={`w-full bg-black min-h-0 ${isDockedInRightPanel ? 'flex-1' : 'aspect-video'}`}>
        <div ref={containerRef} className="w-full h-full" />
      </div>
    </div>
  );
};
