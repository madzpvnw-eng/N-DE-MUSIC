import { MusicProvider, SearchResults, Song, Album, Artist, Playlist, AudioSourceType } from '../types';
import { demoMusicProvider } from './demoMusicProvider';
import { localMusicProvider } from './localMusicProvider';
import { youtubeMusicProvider } from './youtubeMusicProvider';
import { audiusMusicProvider } from './audiusMusicProvider';
import { offlineService } from './offlineService';
import { DEMO_SONGS, DEMO_ALBUMS, DEMO_ARTISTS, DEMO_PLAYLISTS } from '../data/demoCatalog';

class MusicService {
  private activeProviderId: string = 'audius';
  private providers: Map<string, MusicProvider> = new Map();

  constructor() {
    this.providers.set(demoMusicProvider.id, demoMusicProvider);
    this.providers.set(audiusMusicProvider.id, audiusMusicProvider);
    this.providers.set(localMusicProvider.id, localMusicProvider);
    this.providers.set(youtubeMusicProvider.id, youtubeMusicProvider);
  }

  getProvider(id: string): MusicProvider {
    return this.providers.get(id) || demoMusicProvider;
  }

  getAllProviders(): MusicProvider[] {
    return Array.from(this.providers.values());
  }

  getActiveProvider(): MusicProvider {
    return this.providers.get(this.activeProviderId) || demoMusicProvider;
  }

  setActiveProvider(providerId: string): void {
    if (this.providers.has(providerId)) {
      this.activeProviderId = providerId;
    }
  }

  // --- CATALOG DISCOVERY & RECOMMENDATIONS ---
  async getPopularSongs(): Promise<Song[]> {
    if (this.activeProviderId === 'audius') {
      const trending = await audiusMusicProvider.getTrendingTracks(20);
      if (trending.length > 0) return trending;
    }
    return DEMO_SONGS;
  }

  async getAudiusTrending(limit: number = 20, offset: number = 0, genre?: string): Promise<Song[]> {
    return audiusMusicProvider.getTrendingTracks(limit, offset, genre);
  }

  async searchAudiusTracks(query: string, limit: number = 25, offset: number = 0): Promise<Song[]> {
    return audiusMusicProvider.searchTracks(query, limit, offset);
  }

  async getFeaturedPlaylists(): Promise<Playlist[]> {
    if (this.activeProviderId === 'audius') {
      const trending = await audiusMusicProvider.getTrendingPlaylists(6);
      if (trending.length > 0) return trending;
    }
    return DEMO_PLAYLISTS;
  }

  async getRecentAlbums(): Promise<Album[]> {
    return DEMO_ALBUMS;
  }

  async getTopArtists(): Promise<Artist[]> {
    return DEMO_ARTISTS;
  }

  // --- UNIFIED PROVIDER OPERATIONS ---
  async search(
    query: string,
    filter: 'all' | 'songs' | 'albums' | 'artists' | 'playlists' = 'all',
    preferredSource?: 'all' | 'youtube' | 'audius' | 'demo' | 'local'
  ): Promise<SearchResults> {
    const q = query.trim();

    // 1. Explicit preferred source
    if (preferredSource === 'youtube') {
      return youtubeMusicProvider.search(q, filter);
    }
    if (preferredSource === 'audius') {
      return audiusMusicProvider.search(q, filter);
    }
    if (preferredSource === 'demo') {
      return demoMusicProvider.search(q, filter);
    }
    if (preferredSource === 'local') {
      return localMusicProvider.search(q, filter);
    }

    // 2. Default: Search across active provider
    const activeResults = await this.getActiveProvider().search(q, filter);

    const mergeIntoActive = (extra: SearchResults, prependSongs: boolean = false) => {
      if (extra.songs.length > 0) {
        const existingIds = new Set(activeResults.songs.map((s) => s.id));
        const newSongs = extra.songs.filter((s) => !existingIds.has(s.id));
        activeResults.songs = prependSongs
          ? [...newSongs, ...activeResults.songs]
          : [...activeResults.songs, ...newSongs];
      }
      if (extra.albums.length > 0) {
        const existingAlbumIds = new Set(activeResults.albums.map((a) => a.id));
        const newAlbums = extra.albums.filter((a) => !existingAlbumIds.has(a.id));
        activeResults.albums = [...activeResults.albums, ...newAlbums];
      }
      if (extra.artists.length > 0) {
        const existingArtistIds = new Set(activeResults.artists.map((a) => a.id));
        const newArtists = extra.artists.filter((a) => !existingArtistIds.has(a.id));
        activeResults.artists = [...activeResults.artists, ...newArtists];
      }
      if (extra.playlists.length > 0) {
        const existingPlaylistIds = new Set(activeResults.playlists.map((p) => p.id));
        const newPlaylists = extra.playlists.filter((p) => !existingPlaylistIds.has(p.id));
        activeResults.playlists = [...activeResults.playlists, ...newPlaylists];
      }
    };

    if (q && (preferredSource === 'all' || this.activeProviderId === 'demo')) {
      const tasks: Promise<void>[] = [];

      // Enrich with YouTube Data API v3 when active provider isn't already YouTube and key is configured
      if (this.activeProviderId !== youtubeMusicProvider.id && (filter === 'all' || filter === 'songs')) {
        tasks.push(
          youtubeMusicProvider
            .checkStatus()
            .then((configured) => (configured ? youtubeMusicProvider.search(q, filter) : null))
            .then((ytResults) => {
              if (ytResults) mergeIntoActive(ytResults, true);
            })
            .catch(() => {})
        );
      }

      // Enrich with live Audius API results (songs, albums, artists, playlists)
      if (this.activeProviderId !== audiusMusicProvider.id) {
        tasks.push(
          audiusMusicProvider
            .search(q, filter)
            .then((audiusResults) => mergeIntoActive(audiusResults, false))
            .catch((err) => {
              console.warn('Audius search merge error:', err);
            })
        );
      }

      await Promise.all(tasks);
    }

    // Also include local tracks if available and not on local provider
    if (this.activeProviderId !== 'local') {
      const localResults = await localMusicProvider.search(q, filter);
      if (localResults.songs.length > 0) {
        const existingIds = new Set(activeResults.songs.map((s) => s.id));
        const newLocal = localResults.songs.filter((s) => !existingIds.has(s.id));
        activeResults.songs = [...newLocal, ...activeResults.songs];
      }
    }

    return activeResults;
  }

  async getYouTubeStatus(force: boolean = false): Promise<boolean> {
    return youtubeMusicProvider.checkStatus(force);
  }

  getYouTubeLastError(): { message: string | null; code: string | null } {
    return youtubeMusicProvider.getLastError();
  }

  async getSong(id: string): Promise<Song | null> {
    if (id.startsWith('local-')) {
      const local = await localMusicProvider.getSong(id);
      if (local) return local;
    }

    if (id.startsWith('yt-')) {
      const yt = await youtubeMusicProvider.getSong(id);
      if (yt) return yt;
    }

    if (id.startsWith('audius-')) {
      const audius = await audiusMusicProvider.getSong(id);
      if (audius) return audius;
    }

    for (const provider of this.providers.values()) {
      const song = await provider.getSong(id);
      if (song) return song;
    }
    return null;
  }

  async getAlbum(id: string): Promise<Album | null> {
    if (id.startsWith('audius-')) {
      return audiusMusicProvider.getAlbum(id);
    }
    return this.getActiveProvider().getAlbum(id);
  }

  async getArtist(id: string): Promise<Artist | null> {
    if (id.startsWith('audius-')) {
      return audiusMusicProvider.getArtist(id);
    }
    return this.getActiveProvider().getArtist(id);
  }

  async getPlaylist(id: string): Promise<Playlist | null> {
    if (id.startsWith('audius-')) {
      return audiusMusicProvider.getPlaylist(id);
    }
    return this.getActiveProvider().getPlaylist(id);
  }

  async getStreamUrl(song: Song): Promise<string> {
    if (song.source === 'local' || song.id.startsWith('local-')) {
      return localMusicProvider.getStreamUrl(song);
    }

    // Prefer live IndexedDB offline copy if downloaded
    const offlineUrl = await offlineService.getPlaybackUrl(song.id);
    if (offlineUrl) {
      return offlineUrl;
    }

    if (song.source === 'audius' || song.id.startsWith('audius-')) {
      return audiusMusicProvider.getStreamUrl(song);
    }

    const provider = this.providers.get(song.source) || this.getActiveProvider();
    const url = await provider.getStreamUrl(song);

    // Reject stale blob: URLs that were not created in the current session
    if (
      url &&
      url.startsWith('blob:') &&
      !localMusicProvider.hasActiveObjectUrl(url) &&
      !offlineService.hasActiveObjectUrl(url)
    ) {
      return '';
    }

    return url;
  }

  canDownload(song: Song): boolean {
    if (song.source === 'youtube-music') return false;
    if (song.source === 'local') return true;
    if (song.source === 'audius') return true;
    return song.canDownload !== false;
  }
}

export const musicService = new MusicService();

