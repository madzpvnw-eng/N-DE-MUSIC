import { MusicProvider, SearchResults, Song, Album, Artist, Playlist, LyricsData, LyricLine } from '../types';

export interface YouTubeTechnicalAnalysis {
  officialApiAvailable: boolean;
  officialApiDetails: string;
  dataRetrievable: string[];
  audioStreamingOfficial: boolean;
  audioStreamingDetails: string;
  browserDirectAudio: boolean;
  browserDirectAudioDetails: string;
  backendRequired: boolean;
  backendDetails: string;
  authenticationRequired: boolean;
  authenticationDetails: string;
  corsRestrictions: string;
  tosRestrictions: string;
  offlineDownloadAllowed: boolean;
  offlineDownloadDetails: string;
  drmProtection: string;
  architecturalResolution: string;
}

export const YOUTUBE_TECHNICAL_ANALYSIS: YouTubeTechnicalAnalysis = {
  officialApiAvailable: true,
  officialApiDetails:
    'YouTube Data API v3 is connected through a server-side proxy (/api/youtube/*) with in-memory TTL caching to conserve daily quota.',
  dataRetrievable: [
    'Video ID, Title, Channel Title & ID',
    'High-resolution thumbnail artwork',
    'Accurate ISO-8601 durations via batched videos.list calls',
    'Embeddability verification',
  ],
  audioStreamingOfficial: false,
  audioStreamingDetails:
    'Raw MP3/AAC extraction is not supported or permitted. Playback uses the official YouTube IFrame Player API inside a visible player dock.',
  browserDirectAudio: false,
  browserDirectAudioDetails:
    'YouTube playback is routed through the official embedded YouTube player while Demo, Audius, and Local files use HTML5 <audio>.',
  backendRequired: true,
  backendDetails:
    'The Express backend proxies YouTube Data API v3 requests so YOUTUBE_API_KEY remains exclusively on the server.',
  authenticationRequired: true,
  authenticationDetails:
    'Requires a server-side YOUTUBE_API_KEY environment variable configured in AI Studio Secrets.',
  corsRestrictions:
    'Backend proxying eliminates browser CORS exposure and keeps quota controls server-side.',
  tosRestrictions:
    'Strictly follows YouTube Terms of Service: visible official IFrame Player, no audio/video separation, and offline downloads permanently disabled.',
  offlineDownloadAllowed: false,
  offlineDownloadDetails:
    'Downloading YouTube tracks to IndexedDB or disk is strictly disabled.',
  drmProtection: 'Playback is securely handled by YouTube itself inside its official iframe.',
  architecturalResolution:
    'NØDE MUSIC uses a hybrid playback engine: HTML5 <audio> for open/local tracks and the official YouTube IFrame Player API for YouTube tracks.',
};

interface NormalizedYouTubeTrack {
  id: string;
  videoId: string;
  title: string;
  artistName: string;
  channelId: string;
  artwork: string;
  duration: number;
  publishedYear: number;
}

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export interface YouTubeQuotaInfo {
  configured: boolean;
  quotaExhausted: boolean;
  quotaResetAt: number | null;
  quotaMessage: string | null;
}

export class YouTubeMusicProvider implements MusicProvider {
  id = 'youtube-music';
  name = 'YouTube Music (Official API)';
  description =
    'Search mainstream tracks via YouTube Data API v3 and play them with the official YouTube IFrame Player.';
  isAvailable = true;

  private statusCache: { info: YouTubeQuotaInfo; checkedAt: number } | null = null;
  private lastError: string | null = null;
  private lastErrorCode: string | null = null;

  getLastError(): { message: string | null; code: string | null } {
    return { message: this.lastError, code: this.lastErrorCode };
  }

  getCachedQuotaInfo(): YouTubeQuotaInfo | null {
    return this.statusCache?.info || null;
  }

  private emitQuotaUpdate(info: YouTubeQuotaInfo) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('youtube-quota-updated', { detail: info }));
    }
  }

  async fetchStatusInfo(force: boolean = false): Promise<YouTubeQuotaInfo> {
    const now = Date.now();
    if (!force && this.statusCache && now - this.statusCache.checkedAt < 60_000) {
      return this.statusCache.info;
    }

    try {
      const res = await fetch('/api/youtube/status');
      if (!res.ok) {
        const fallback: YouTubeQuotaInfo = {
          configured: false,
          quotaExhausted: false,
          quotaResetAt: null,
          quotaMessage: null,
        };
        this.statusCache = { info: fallback, checkedAt: now };
        return fallback;
      }
      const data = await res.json();
      const info: YouTubeQuotaInfo = {
        configured: Boolean(data?.configured),
        quotaExhausted: Boolean(data?.quotaExhausted),
        quotaResetAt: typeof data?.quotaResetAt === 'number' ? data.quotaResetAt : null,
        quotaMessage: typeof data?.quotaMessage === 'string' ? data.quotaMessage : null,
      };
      this.statusCache = { info, checkedAt: now };
      this.emitQuotaUpdate(info);
      return info;
    } catch {
      const fallback: YouTubeQuotaInfo = {
        configured: false,
        quotaExhausted: false,
        quotaResetAt: null,
        quotaMessage: null,
      };
      this.statusCache = { info: fallback, checkedAt: now };
      return fallback;
    }
  }

  async checkStatus(force: boolean = false): Promise<boolean> {
    const info = await this.fetchStatusInfo(force);
    return info.configured;
  }

  private mapTrackToSong(track: NormalizedYouTubeTrack): Song {
    return {
      id: `yt-${track.videoId}`,
      title: track.title,
      artist: {
        id: `yt-channel-${track.channelId}`,
        name: track.artistName,
        avatar: track.artwork,
      },
      album: {
        id: `yt-album-${track.videoId}`,
        title: 'YouTube',
        artwork: track.artwork,
        year: track.publishedYear,
      },
      duration: track.duration || 0,
      streamUrl: `https://www.youtube.com/watch?v=${track.videoId}`,
      source: 'youtube-music',
      canDownload: false,
      releaseYear: track.publishedYear,
      youtubeVideoId: track.videoId,
      bitrate: 'Official YouTube Stream',
    };
  }

  async search(
    query: string,
    filter: 'all' | 'songs' | 'albums' | 'artists' | 'playlists' = 'all'
  ): Promise<SearchResults> {
    const q = query.trim();
    this.lastError = null;
    this.lastErrorCode = null;

    if (!q || (filter !== 'all' && filter !== 'songs')) {
      return { songs: [], albums: [], artists: [], playlists: [] };
    }

    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(q)}&maxResults=15`);
      const data = await res.json();

      if (!res.ok) {
        this.lastError = data?.error || 'Unable to search YouTube right now.';
        this.lastErrorCode = data?.code || 'UPSTREAM_ERROR';
        if (data?.code === 'KEY_MISSING') {
          const info: YouTubeQuotaInfo = {
            configured: false,
            quotaExhausted: false,
            quotaResetAt: null,
            quotaMessage: null,
          };
          this.statusCache = { info, checkedAt: Date.now() };
          this.emitQuotaUpdate(info);
        } else if (data?.code === 'QUOTA_EXCEEDED') {
          const info: YouTubeQuotaInfo = {
            configured: true,
            quotaExhausted: true,
            quotaResetAt: typeof data?.quotaResetAt === 'number' ? data.quotaResetAt : null,
            quotaMessage: this.lastError,
          };
          this.statusCache = { info, checkedAt: Date.now() };
          this.emitQuotaUpdate(info);
        }
        return { songs: [], albums: [], artists: [], playlists: [] };
      }

      const tracks: NormalizedYouTubeTrack[] = Array.isArray(data?.tracks) ? data.tracks : [];
      const songs = tracks
        .filter((t) => typeof t?.videoId === 'string' && VIDEO_ID_REGEX.test(t.videoId))
        .map((t) => this.mapTrackToSong(t));

      return {
        songs,
        albums: [],
        artists: [],
        playlists: [],
      };
    } catch {
      this.lastError = 'Network error while reaching YouTube search proxy.';
      this.lastErrorCode = 'NETWORK_ERROR';
      return { songs: [], albums: [], artists: [], playlists: [] };
    }
  }

  async getSong(id: string): Promise<Song | null> {
    const rawId = id.replace(/^yt-/, '');
    if (!VIDEO_ID_REGEX.test(rawId)) return null;

    try {
      const res = await fetch(`/api/youtube/video/${encodeURIComponent(rawId)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.track) return null;
      return this.mapTrackToSong(data.track);
    } catch {
      return null;
    }
  }

  async getAlbum(_id: string): Promise<Album | null> {
    return null;
  }

  async getArtist(_id: string): Promise<Artist | null> {
    return null;
  }

  async getPlaylist(_id: string): Promise<Playlist | null> {
    return null;
  }

  async getStreamUrl(song: Song): Promise<string> {
    const videoId = song.youtubeVideoId || song.id.replace(/^yt-/, '');
    if (!VIDEO_ID_REGEX.test(videoId)) return '';
    return `https://www.youtube.com/watch?v=${videoId}`;
  }

  canDownload(_song: Song): boolean {
    return false;
  }
}

export const youtubeMusicProvider = new YouTubeMusicProvider();

const captionsClientCache = new Map<string, LyricsData | null>();

export async function fetchYouTubeCaptions(
  videoId: string,
  meta?: { title?: string; artist?: string; duration?: number }
): Promise<LyricsData | null> {
  const cleanId = videoId.replace(/^yt-/, '');
  if (!VIDEO_ID_REGEX.test(cleanId)) return null;

  if (captionsClientCache.has(cleanId)) {
    return captionsClientCache.get(cleanId) ?? null;
  }

  // 1. Primary: Official YouTube subtitles/CC
  try {
    const res = await fetch(`/api/youtube/captions/${encodeURIComponent(cleanId)}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.available && Array.isArray(data?.lines) && data.lines.length > 0) {
        const lines: LyricLine[] = data.lines
          .filter(
            (l: any) =>
              typeof l?.time === 'number' &&
              Number.isFinite(l.time) &&
              typeof l?.text === 'string' &&
              l.text.trim().length > 0
          )
          .map((l: any) => ({ time: l.time, text: l.text.trim() }));

        if (lines.length > 0) {
          const lyrics: LyricsData = {
            songId: `yt-${cleanId}`,
            isSynced: true,
            lines,
            language: typeof data?.language === 'string' ? data.language : null,
            languageName: typeof data?.languageName === 'string' ? data.languageName : null,
            isAutoGenerated: Boolean(data?.isAutoGenerated),
            source: 'youtube-captions',
          };
          captionsClientCache.set(cleanId, lyrics);
          return lyrics;
        }
      }
    }
  } catch {
    // continue to fallback
  }

  // 2. Fallback: Synced lyrics via LRCLIB (handles YouTube cloud IP bot-check blocks)
  if (meta?.title) {
    try {
      const params = new URLSearchParams({
        title: meta.title,
        artist: meta.artist || '',
        duration: String(Math.round(meta.duration || 0)),
      });
      const res = await fetch(`/api/lyrics?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.available && Array.isArray(data?.lines) && data.lines.length > 0) {
          const lines: LyricLine[] = data.lines
            .filter(
              (l: any) =>
                typeof l?.time === 'number' &&
                Number.isFinite(l.time) &&
                typeof l?.text === 'string' &&
                l.text.trim().length > 0
            )
            .map((l: any) => ({ time: l.time, text: l.text.trim() }));

          if (lines.length > 0) {
            const lyrics: LyricsData = {
              songId: `yt-${cleanId}`,
              isSynced: Boolean(data?.isSynced),
              lines,
              language: null,
              languageName: null,
              isAutoGenerated: false,
              source: 'lrclib',
            };
            captionsClientCache.set(cleanId, lyrics);
            return lyrics;
          }
        }
      }
    } catch {
      // ignore fallback network errors
    }
  }

  captionsClientCache.set(cleanId, null);
  return null;
}
