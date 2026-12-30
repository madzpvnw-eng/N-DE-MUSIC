import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { Song, RepeatMode, LyricsData } from '../types';
import { storageService } from '../services/storageService';
import { musicService } from '../services/musicService';
import { fetchYouTubeCaptions } from '../services/youtubeMusicProvider';

export interface YouTubePlayerController {
  loadAndPlay: (videoId: string) => void;
  play: () => void;
  pause: () => void;
  stop: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (volume: number, isMuted: boolean) => void;
}

interface PlayerContextType {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  repeatMode: RepeatMode;
  shuffle: boolean;
  queue: Song[];
  queueIndex: number;
  isFullscreen: boolean;
  isLyricsOpen: boolean;
  isQueueOpen: boolean;
  isLoading: boolean;
  error: string | null;
  activeLyrics: LyricsData | null;
  isLoadingLyrics: boolean;

  playSong: (song: Song, newQueue?: Song[]) => Promise<void>;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addToQueue: (song: Song) => void;
  playNextInQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (from: number, to: number) => void;
  clearQueue: () => void;
  setIsFullscreen: (open: boolean) => void;
  setIsLyricsOpen: (open: boolean) => void;
  setIsQueueOpen: (open: boolean) => void;
  clearError: () => void;
  stopCurrentPlayback: () => void;

  registerYouTubeController: (controller: YouTubePlayerController | null) => void;
  handleYouTubeStateChange: (state: number) => void;
  handleYouTubeProgress: (time: number, dur: number) => void;
  handleYouTubeError: (code: number) => void;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

const isYouTubeSong = (song: Song | null | undefined): boolean =>
  Boolean(song && song.source === 'youtube-music' && song.youtubeVideoId);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytControllerRef = useRef<YouTubePlayerController | null>(null);
  const playRequestIdRef = useRef<number>(0);

  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [queue, setQueue] = useState<Song[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isLyricsOpen, setIsLyricsOpen] = useState<boolean>(false);
  const [isQueueOpen, setIsQueueOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeLyrics, setActiveLyrics] = useState<LyricsData | null>(null);
  const [isLoadingLyrics, setIsLoadingLyrics] = useState<boolean>(false);

  const currentSongRef = useRef<Song | null>(null);
  const queueRef = useRef<Song[]>([]);
  const queueIndexRef = useRef<number>(-1);
  const repeatModeRef = useRef<RepeatMode>('all');

  useEffect(() => {
    currentSongRef.current = currentSong;
  }, [currentSong]);

  // Fetch synced YouTube subtitles strictly when playing a YouTube track
  useEffect(() => {
    let cancelled = false;

    if (!currentSong || currentSong.source !== 'youtube-music' || !currentSong.youtubeVideoId) {
      setActiveLyrics(null);
      setIsLoadingLyrics(false);
      return;
    }

    const videoId = currentSong.youtubeVideoId;
    const meta = {
      title: currentSong.title,
      artist: currentSong.artist.name,
      duration: currentSong.duration,
    };
    setActiveLyrics(null);
    setIsLoadingLyrics(true);

    fetchYouTubeCaptions(videoId, meta)
      .then((lyrics) => {
        if (cancelled) return;
        setActiveLyrics(lyrics);
        setIsLoadingLyrics(false);
      })
      .catch(() => {
        if (cancelled) return;
        setActiveLyrics(null);
        setIsLoadingLyrics(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentSong?.id, currentSong?.source, currentSong?.youtubeVideoId]);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    queueIndexRef.current = queueIndex;
  }, [queueIndex]);

  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);

  // Initialize audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    // Load initial settings from storage
    const saved = storageService.getSettings();
    audio.volume = saved.volume;
    setVolumeState(saved.volume);
    setRepeatMode(saved.repeatMode);
    setShuffle(saved.shuffle);

    const onPlay = () => {
      if (!isYouTubeSong(currentSongRef.current)) setIsPlaying(true);
    };
    const onPause = () => {
      if (!isYouTubeSong(currentSongRef.current)) setIsPlaying(false);
    };
    const onTimeUpdate = () => {
      if (!isYouTubeSong(currentSongRef.current)) setCurrentTime(audio.currentTime);
    };
    const onLoadedMetadata = () => {
      if (!isYouTubeSong(currentSongRef.current)) {
        if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
          setDuration(audio.duration);
        }
        setIsLoading(false);
      }
    };
    const onWaiting = () => {
      if (!isYouTubeSong(currentSongRef.current)) setIsLoading(true);
    };
    const onPlaying = () => {
      if (!isYouTubeSong(currentSongRef.current)) setIsLoading(false);
    };
    const onError = () => {
      if (isYouTubeSong(currentSongRef.current)) return;
      if (!audio.getAttribute('src') || audio.error?.code === MediaError.MEDIA_ERR_ABORTED) {
        return;
      }
      setIsLoading(false);
      setIsPlaying(false);
      setError('Unable to play this track. The source might be temporarily offline or restricted.');
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('error', onError);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  }, []);

  // Update MediaSession API for OS and Lockscreen controls
  useEffect(() => {
    if (!currentSong || !('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong.title,
        artist: currentSong.artist.name,
        album: currentSong.album.title,
        artwork: [
          { src: currentSong.album.artwork, sizes: '96x96', type: 'image/jpeg' },
          { src: currentSong.album.artwork, sizes: '256x256', type: 'image/jpeg' },
          { src: currentSong.album.artwork, sizes: '512x512', type: 'image/jpeg' },
        ],
      });

      navigator.mediaSession.setActionHandler('play', () => {
        if (isYouTubeSong(currentSongRef.current)) {
          ytControllerRef.current?.play();
          return;
        }
        const audio = audioRef.current;
        if (!audio) return;
        const hasValidSource =
          Boolean(audio.getAttribute('src')) &&
          audio.networkState !== HTMLMediaElement.NETWORK_NO_SOURCE &&
          !audio.error &&
          audio.readyState > 0;
        if (!hasValidSource) {
          startPlayback(currentSong);
          return;
        }
        audio.play().catch((err) => {
          if (err?.name === 'AbortError') return;
          if (err?.name === 'NotSupportedError') {
            startPlayback(currentSong);
          }
        });
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (isYouTubeSong(currentSongRef.current)) {
          ytControllerRef.current?.pause();
        } else {
          audioRef.current?.pause();
        }
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        previous();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        next();
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
          seek(details.seekTime);
        }
      });
    } catch (e) {
      console.warn('MediaSession configuration warning:', e);
    }
  }, [currentSong]);

  // Audio ended handler according to repeat modes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = () => {
      if (isYouTubeSong(currentSongRef.current)) return;
      if (repeatMode === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }

      if (queue.length > 0) {
        const nextIdx = queueIndex + 1;
        if (nextIdx < queue.length) {
          playFromQueue(nextIdx);
        } else if (repeatMode === 'all') {
          playFromQueue(0);
        } else {
          setIsPlaying(false);
        }
      }
    };

    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('ended', onEnded);
    };
  }, [repeatMode, queue, queueIndex]);

  const registerYouTubeController = useCallback((controller: YouTubePlayerController | null) => {
    ytControllerRef.current = controller;
  }, []);

  const handleYouTubeProgress = useCallback((time: number, dur: number) => {
    if (!isYouTubeSong(currentSongRef.current)) return;
    setCurrentTime(time);
    if (dur > 0 && isFinite(dur)) {
      setDuration(dur);
    }
  }, []);

  const handleYouTubeError = useCallback((code: number) => {
    if (!isYouTubeSong(currentSongRef.current)) return;
    setIsLoading(false);
    setIsPlaying(false);
    if (code === 101 || code === 150) {
      setError('The video owner disabled embedded playback. Open it on YouTube or choose another version.');
    } else if (code === 100) {
      setError('This YouTube video was removed or is unavailable.');
    } else {
      setError('Unable to load the YouTube player. Check your connection and try again.');
    }
  }, []);

  // Helper to start playback
  const playFromQueue = async (index: number) => {
    const q = queueRef.current;
    if (index < 0 || index >= q.length) return;
    const song = q[index];
    setQueueIndex(index);
    await startPlayback(song);
  };

  const handleYouTubeStateChange = useCallback((state: number) => {
    if (!isYouTubeSong(currentSongRef.current)) return;
    // YT.PlayerState: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
    if (state === 1) {
      setIsPlaying(true);
      setIsLoading(false);
    } else if (state === 2) {
      setIsPlaying(false);
      setIsLoading(false);
    } else if (state === 3) {
      setIsLoading(true);
    } else if (state === 0) {
      const mode = repeatModeRef.current;
      const q = queueRef.current;
      const idx = queueIndexRef.current;
      if (mode === 'one') {
        ytControllerRef.current?.seekTo(0);
        ytControllerRef.current?.play();
        return;
      }
      if (q.length > 0) {
        const nextIdx = idx + 1;
        if (nextIdx < q.length) {
          playFromQueue(nextIdx);
        } else if (mode === 'all') {
          playFromQueue(0);
        } else {
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    }
  }, []);

  const startPlayback = async (song: Song) => {
    const requestId = ++playRequestIdRef.current;

    setError(null);
    setIsLoading(true);
    setCurrentSong(song);
    currentSongRef.current = song;
    setCurrentTime(0);
    setDuration(song.duration || 0);

    // Handle official YouTube IFrame playback
    if (isYouTubeSong(song) && song.youtubeVideoId) {
      audioRef.current?.pause();
      if (audioRef.current) {
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      }
      ytControllerRef.current?.loadAndPlay(song.youtubeVideoId);
      setIsPlaying(true);
      await storageService.addHistory(song);
      return;
    }

    // Stop YouTube iframe if switching back to HTML5 Audio
    ytControllerRef.current?.stop();

    if (!audioRef.current) return;
    audioRef.current.pause();

    try {
      const streamUrl = await musicService.getStreamUrl(song);
      if (requestId !== playRequestIdRef.current || !audioRef.current) {
        return;
      }
      if (!streamUrl) {
        throw new Error('Stream URL is not available.');
      }

      const audio = audioRef.current;
      audio.src = streamUrl;
      await audio.play();

      if (requestId !== playRequestIdRef.current) {
        return;
      }
      setIsPlaying(true);
      setIsLoading(false);

      // Record to history without persisting ephemeral blob: URLs
      const historySong =
        song.streamUrl.startsWith('blob:') ? { ...song, streamUrl: '', fileBlob: undefined } : song;
      await storageService.addHistory(historySong);
    } catch (err: any) {
      if (requestId !== playRequestIdRef.current || err?.name === 'AbortError') {
        return;
      }
      console.error('Audio playback error:', err);
      setIsLoading(false);
      setIsPlaying(false);
      setError(`Unable to play "${song.title}". Check connection or select another track.`);
    }
  };

  const stopCurrentPlayback = () => {
    playRequestIdRef.current++;
    ytControllerRef.current?.stop();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentSong(null);
    currentSongRef.current = null;
    setCurrentTime(0);
    setDuration(0);
  };

  const playSong = async (song: Song, newQueue?: Song[]) => {
    let targetQueue = queue;
    let targetIndex = 0;

    if (newQueue && newQueue.length > 0) {
      targetQueue = [...newQueue];
      targetIndex = targetQueue.findIndex((s) => s.id === song.id);
      if (targetIndex === -1) {
        targetQueue.unshift(song);
        targetIndex = 0;
      }
    } else {
      const existingIdx = queue.findIndex((s) => s.id === song.id);
      if (existingIdx !== -1) {
        targetIndex = existingIdx;
      } else {
        targetQueue = [...queue, song];
        targetIndex = targetQueue.length - 1;
      }
    }

    setQueue(targetQueue);
    setQueueIndex(targetIndex);
    await startPlayback(song);
  };

  const togglePlay = () => {
    if (!currentSong) {
      if (queue.length > 0) {
        playFromQueue(0);
      }
      return;
    }

    if (isYouTubeSong(currentSong)) {
      if (isPlaying) {
        ytControllerRef.current?.pause();
      } else {
        ytControllerRef.current?.play();
      }
      return;
    }

    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      return;
    }

    const audio = audioRef.current;
    const hasValidSource =
      Boolean(audio.getAttribute('src')) &&
      audio.networkState !== HTMLMediaElement.NETWORK_NO_SOURCE &&
      !audio.error &&
      audio.readyState > 0;

    if (!hasValidSource) {
      startPlayback(currentSong);
      return;
    }

    audio.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      if (err?.name === 'NotSupportedError') {
        startPlayback(currentSong);
        return;
      }
      console.error('Failed to resume playback:', err);
      setError('Playback blocked by browser autoplay policy. Click play again.');
    });
  };

  const next = () => {
    if (queue.length === 0) return;

    if (shuffle) {
      const randomIndex = Math.floor(Math.random() * queue.length);
      playFromQueue(randomIndex);
      return;
    }

    const nextIndex = queueIndex + 1;
    if (nextIndex < queue.length) {
      playFromQueue(nextIndex);
    } else if (repeatMode === 'all') {
      playFromQueue(0);
    }
  };

  const previous = () => {
    const activeTime = isYouTubeSong(currentSong) ? currentTime : audioRef.current?.currentTime || 0;

    if (activeTime > 3) {
      seek(0);
      return;
    }

    if (queue.length === 0) return;

    const prevIndex = queueIndex - 1;
    if (prevIndex >= 0) {
      playFromQueue(prevIndex);
    } else if (repeatMode === 'all') {
      playFromQueue(queue.length - 1);
    } else {
      seek(0);
    }
  };

  const seek = (seconds: number) => {
    const maxDur = duration || audioRef.current?.duration || 0;
    const clamped = maxDur > 0 ? Math.max(0, Math.min(seconds, maxDur)) : Math.max(0, seconds);
    if (isYouTubeSong(currentSong)) {
      ytControllerRef.current?.seekTo(clamped);
    } else if (audioRef.current) {
      audioRef.current.currentTime = clamped;
    }
    setCurrentTime(clamped);
  };

  const setVolume = (vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
    const nextMuted = clamped > 0 && isMuted ? false : isMuted;
    if (clamped > 0 && isMuted) {
      setIsMuted(false);
    }
    ytControllerRef.current?.setVolume(clamped, nextMuted);
    const currentSettings = storageService.getSettings();
    storageService.saveSettings({ ...currentSettings, volume: clamped });
  };

  const toggleMute = () => {
    if (isMuted) {
      const restored = volume || 0.5;
      if (audioRef.current) audioRef.current.volume = restored;
      ytControllerRef.current?.setVolume(restored, false);
      setIsMuted(false);
    } else {
      if (audioRef.current) audioRef.current.volume = 0;
      ytControllerRef.current?.setVolume(volume, true);
      setIsMuted(true);
    }
  };

  const toggleShuffle = () => {
    const nextVal = !shuffle;
    setShuffle(nextVal);
    const s = storageService.getSettings();
    storageService.saveSettings({ ...s, shuffle: nextVal });
  };

  const toggleRepeat = () => {
    const modes: RepeatMode[] = ['off', 'all', 'one'];
    const currentIdx = modes.indexOf(repeatMode);
    const nextMode = modes[(currentIdx + 1) % modes.length];
    setRepeatMode(nextMode);
    const s = storageService.getSettings();
    storageService.saveSettings({ ...s, repeatMode: nextMode });
  };

  const addToQueue = (song: Song) => {
    setQueue((prev) => [...prev, song]);
  };

  const playNextInQueue = (song: Song) => {
    setQueue((prev) => {
      const copy = [...prev];
      copy.splice(queueIndex + 1, 0, song);
      return copy;
    });
  };

  const removeFromQueue = (index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
    if (index < queueIndex) {
      setQueueIndex((prev) => prev - 1);
    } else if (index === queueIndex && queue.length > 1) {
      next();
    }
  };

  const reorderQueue = (from: number, to: number) => {
    setQueue((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
    if (from === queueIndex) {
      setQueueIndex(to);
    } else if (from < queueIndex && to >= queueIndex) {
      setQueueIndex((prev) => prev - 1);
    } else if (from > queueIndex && to <= queueIndex) {
      setQueueIndex((prev) => prev + 1);
    }
  };

  const clearQueue = () => {
    if (currentSong) {
      setQueue([currentSong]);
      setQueueIndex(0);
    } else {
      setQueue([]);
      setQueueIndex(-1);
    }
  };

  const clearError = () => setError(null);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          seek(currentTime + 5);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          seek(currentTime - 5);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(volume + 0.05);
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(volume - 0.05);
          break;
        case 'KeyM':
          e.preventDefault();
          toggleMute();
          break;
        case 'KeyL':
          e.preventDefault();
          setIsLyricsOpen(!isLyricsOpen);
          break;
        case 'KeyQ':
          e.preventDefault();
          setIsQueueOpen(!isQueueOpen);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, currentTime, volume, isMuted, isLyricsOpen, isQueueOpen, duration]);

  return (
    <PlayerContext.Provider
      value={{
        currentSong,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        repeatMode,
        shuffle,
        queue,
        queueIndex,
        isFullscreen,
        isLyricsOpen,
        isQueueOpen,
        isLoading,
        error,
        activeLyrics,
        isLoadingLyrics,

        playSong,
        togglePlay,
        next,
        previous,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        toggleRepeat,
        addToQueue,
        playNextInQueue,
        removeFromQueue,
        reorderQueue,
        clearQueue,
        setIsFullscreen,
        setIsLyricsOpen,
        setIsQueueOpen,
        clearError,
        stopCurrentPlayback,

        registerYouTubeController,
        handleYouTubeStateChange,
        handleYouTubeProgress,
        handleYouTubeError,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = (): PlayerContextType => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
