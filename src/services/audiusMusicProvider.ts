import { MusicProvider, SearchResults, Song, Album, Artist, Playlist } from '../types';

const AUDIUS_APP_NAME = 'NODE_MUSIC';
const DEFAULT_NODE = 'https://api.audius.co';

export const AUDIUS_GENRES = [
  'All',
  'Electronic',
  'Hip-Hop/Rap',
  'Pop',
  'Lo-Fi',
  'House',
  'Techno',
  'Ambient',
  'Rock',
  'Jazz',
  'R&B/Soul',
] as const;

export interface AudiusRawTrack {
  id: string | number;
  track_id?: number;
  title: string;
  duration: number;
  genre?: string;
  release_date?: string;
  is_streamable?: boolean;
  is_stream_gated?: boolean;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  user?: {
    id: string | number;
    user_id?: number;
    name: string;
    handle?: string;
    bio?: string;
    profile_picture?: {
      '150x150'?: string;
      '480x480'?: string;
      '1000x1000'?: string;
    };
  };
}

export interface AudiusRawUser {
  id: string | number;
  name: string;
  handle?: string;
  bio?: string;
  profile_picture?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  cover_photo?: {
    '640x'?: string;
    '2000x'?: string;
  };
  follower_count?: number;
}

export interface AudiusRawPlaylist {
  id: string | number;
  playlist_name: string;
  description?: string;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  track_count?: number;
}

export class AudiusMusicProvider implements MusicProvider {
  id = 'audius';
  name = 'Audius Cloud Streaming (Open API)';
  description = 'Decentralized public music catalog with millions of real tracks, direct streaming, and offline download support.';
  isAvailable = true;

  private baseUrl: string = DEFAULT_NODE;

  private extractTrackId(id: string): string {
    return id.replace(/^audius-/, '');
  }

  private isPlayableTrack(track: AudiusRawTrack): boolean {
    const rawId = track.id ?? track.track_id;
    if (rawId === undefined || rawId === null || String(rawId).trim() === '') return false;
    if (track.is_streamable === false) return false;
    if (track.is_stream_gated === true) return false;
    return true;
  }

  private mapTrackToSong(track: AudiusRawTrack): Song {
    const rawId = String(track.id || track.track_id);
    const artwork =
      track.artwork?.['480x480'] ||
      track.artwork?.['1000x1000'] ||
      track.artwork?.['150x150'] ||
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80';

    const artistName = track.user?.name || 'Unknown Artist';
    const artistAvatar =
      track.user?.profile_picture?.['480x480'] ||
      track.user?.profile_picture?.['150x150'] ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';

    const artistId = `audius-user-${track.user?.id || track.user?.user_id || 'unknown'}`;
    const releaseYear = track.release_date ? new Date(track.release_date).getFullYear() : 2026;

    return {
      id: `audius-${rawId}`,
      title: track.title || 'Untitled Track',
      artist: {
        id: artistId,
        name: artistName,
        avatar: artistAvatar,
      },
      album: {
        id: `audius-album-${rawId}`,
        title: track.title,
        artwork,
        year: releaseYear,
      },
      duration: Math.max(1, Math.round(track.duration || 180)),
      streamUrl: `${this.baseUrl}/v1/tracks/${rawId}/stream?app_name=${AUDIUS_APP_NAME}`,
      source: 'audius',
      canDownload: true,
      genre: track.genre || 'Electronic',
      releaseYear,
      bitrate: '320 kbps (High Fidelity)',
    };
  }

  async getTrendingTracks(limit: number = 20, offset: number = 0, genre?: string): Promise<Song[]> {
    try {
      const params = new URLSearchParams({
        app_name: AUDIUS_APP_NAME,
        limit: String(limit),
        offset: String(offset),
      });
      if (genre && genre !== 'All') {
        params.set('genre', genre);
      }
      const response = await fetch(`${this.baseUrl}/v1/tracks/trending?${params.toString()}`);
      if (!response.ok) throw new Error(`Trending fetch failed: ${response.status}`);
      const json = await response.json();
      const tracks: AudiusRawTrack[] = (json.data || []).filter((t: AudiusRawTrack) =>
        this.isPlayableTrack(t)
      );
      return tracks.map((t) => this.mapTrackToSong(t));
    } catch (err) {
      console.warn('Audius trending tracks fetch error, returning fallback:', err);
      return [];
    }
  }

  async searchTracks(query: string, limit: number = 25, offset: number = 0): Promise<Song[]> {
    const q = query.trim();
    if (!q) return this.getTrendingTracks(limit, offset);

    try {
      const params = new URLSearchParams({
        query: q,
        app_name: AUDIUS_APP_NAME,
        limit: String(limit),
        offset: String(offset),
      });
      const response = await fetch(`${this.baseUrl}/v1/tracks/search?${params.toString()}`);
      if (!response.ok) return [];
      const json = await response.json();
      return (json.data || [])
        .filter((t: AudiusRawTrack) => this.isPlayableTrack(t))
        .map((t: AudiusRawTrack) => this.mapTrackToSong(t));
    } catch (err) {
      console.warn('Audius searchTracks error:', err);
      return [];
    }
  }

  async getTrendingPlaylists(limit: number = 6): Promise<Playlist[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/v1/playlists/trending?app_name=${AUDIUS_APP_NAME}&limit=${limit}`
      );
      if (!response.ok) throw new Error(`Trending playlists failed: ${response.status}`);
      const json = await response.json();
      const playlists: AudiusRawPlaylist[] = json.data || [];

      return playlists.map((p) => {
        const pId = String(p.id);
        const artwork =
          p.artwork?.['480x480'] ||
          p.artwork?.['1000x1000'] ||
          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80';

        return {
          id: `audius-playlist-${pId}`,
          name: p.playlist_name || 'Trending Mix',
          description: p.description || 'Curated trending playlist from Audius Cloud network.',
          coverUrl: artwork,
          songs: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      });
    } catch (err) {
      console.warn('Audius trending playlists fetch error:', err);
      return [];
    }
  }

  async search(
    query: string,
    filter: 'all' | 'songs' | 'albums' | 'artists' | 'playlists' = 'all'
  ): Promise<SearchResults> {
    const q = query.trim();
    if (!q) {
      const trending = await this.getTrendingTracks(15);
      return {
        songs: trending,
        albums: [],
        artists: [],
        playlists: [],
      };
    }

    const encoded = encodeURIComponent(q);
    const fetchPromises: Promise<any>[] = [];

    // 1. Tracks search
    if (filter === 'all' || filter === 'songs' || filter === 'albums') {
      fetchPromises.push(
        fetch(`${this.baseUrl}/v1/tracks/search?query=${encoded}&app_name=${AUDIUS_APP_NAME}&limit=25`)
          .then((r) => (r.ok ? r.json() : { data: [] }))
          .catch(() => ({ data: [] }))
      );
    } else {
      fetchPromises.push(Promise.resolve({ data: [] }));
    }

    // 2. Artists search
    if (filter === 'all' || filter === 'artists') {
      fetchPromises.push(
        fetch(`${this.baseUrl}/v1/users/search?query=${encoded}&app_name=${AUDIUS_APP_NAME}&limit=8`)
          .then((r) => (r.ok ? r.json() : { data: [] }))
          .catch(() => ({ data: [] }))
      );
    } else {
      fetchPromises.push(Promise.resolve({ data: [] }));
    }

    // 3. Playlists search
    if (filter === 'all' || filter === 'playlists') {
      fetchPromises.push(
        fetch(`${this.baseUrl}/v1/playlists/search?query=${encoded}&app_name=${AUDIUS_APP_NAME}&limit=8`)
          .then((r) => (r.ok ? r.json() : { data: [] }))
          .catch(() => ({ data: [] }))
      );
    } else {
      fetchPromises.push(Promise.resolve({ data: [] }));
    }

    const [tracksRes, usersRes, playlistsRes] = await Promise.all(fetchPromises);

    const songs: Song[] = (tracksRes.data || [])
      .filter((t: AudiusRawTrack) => this.isPlayableTrack(t))
      .map((t: AudiusRawTrack) => this.mapTrackToSong(t));

    // Derive mock Albums from tracks with artwork
    const albums: Album[] = songs.slice(0, 6).map((song) => ({
      id: song.album.id,
      title: song.album.title,
      artist: song.artist,
      artwork: song.album.artwork,
      year: song.album.year || 2026,
      genre: song.genre,
      songs: [song],
    }));

    const artists: Artist[] = (usersRes.data || []).map((u: AudiusRawUser) => {
      const uId = String(u.id);
      const avatar =
        u.profile_picture?.['480x480'] ||
        u.profile_picture?.['150x150'] ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';

      return {
        id: `audius-user-${uId}`,
        name: u.name,
        avatar,
        banner: u.cover_photo?.['2000x'] || u.cover_photo?.['640x'],
        bio: u.bio || `@${u.handle || u.name} on Audius Network`,
        monthlyListeners: u.follower_count ? `${u.follower_count.toLocaleString()} Followers` : undefined,
        popularSongs: [],
        albums: [],
      };
    });

    const playlists: Playlist[] = (playlistsRes.data || []).map((p: AudiusRawPlaylist) => {
      const pId = String(p.id);
      const artwork =
        p.artwork?.['480x480'] ||
        p.artwork?.['1000x1000'] ||
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80';

      return {
        id: `audius-playlist-${pId}`,
        name: p.playlist_name,
        description: p.description || 'Playlist from Audius network',
        coverUrl: artwork,
        songs: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    });

    return {
      songs: filter === 'all' || filter === 'songs' ? songs : [],
      albums: filter === 'all' || filter === 'albums' ? albums : [],
      artists: filter === 'all' || filter === 'artists' ? artists : [],
      playlists: filter === 'all' || filter === 'playlists' ? playlists : [],
    };
  }

  async getSong(id: string): Promise<Song | null> {
    const rawId = this.extractTrackId(id);
    try {
      const res = await fetch(`${this.baseUrl}/v1/tracks/${rawId}?app_name=${AUDIUS_APP_NAME}`);
      if (!res.ok) return null;
      const json = await res.json();
      if (!json.data) return null;
      return this.mapTrackToSong(json.data);
    } catch {
      return null;
    }
  }

  async getAlbum(id: string): Promise<Album | null> {
    const rawId = id.replace(/^audius-album-/, '');
    const song = await this.getSong(rawId);
    if (!song) return null;

    return {
      id: song.album.id,
      title: song.album.title,
      artist: song.artist,
      artwork: song.album.artwork,
      year: song.album.year || 2026,
      genre: song.genre,
      songs: [song],
    };
  }

  async getArtist(id: string): Promise<Artist | null> {
    const rawId = id.replace(/^audius-user-/, '');
    try {
      const [userRes, tracksRes] = await Promise.all([
        fetch(`${this.baseUrl}/v1/users/${rawId}?app_name=${AUDIUS_APP_NAME}`).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${this.baseUrl}/v1/users/${rawId}/tracks?app_name=${AUDIUS_APP_NAME}&limit=15`).then((r) =>
          r.ok ? r.json() : null
        ),
      ]);

      if (!userRes?.data) return null;
      const u: AudiusRawUser = userRes.data;
      const songs: Song[] = (tracksRes?.data || [])
        .filter((t: AudiusRawTrack) => this.isPlayableTrack(t))
        .map((t: AudiusRawTrack) => this.mapTrackToSong(t));

      const avatar =
        u.profile_picture?.['480x480'] ||
        u.profile_picture?.['150x150'] ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';

      return {
        id: `audius-user-${rawId}`,
        name: u.name,
        avatar,
        banner: u.cover_photo?.['2000x'] || u.cover_photo?.['640x'],
        bio: u.bio || `@${u.handle || u.name} on Audius Network`,
        monthlyListeners: u.follower_count ? `${u.follower_count.toLocaleString()} Followers` : undefined,
        popularSongs: songs,
        albums: [],
      };
    } catch {
      return null;
    }
  }

  async getPlaylist(id: string): Promise<Playlist | null> {
    const rawId = id.replace(/^audius-playlist-/, '');
    try {
      const [playlistRes, tracksRes] = await Promise.all([
        fetch(`${this.baseUrl}/v1/playlists/${rawId}?app_name=${AUDIUS_APP_NAME}`).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${this.baseUrl}/v1/playlists/${rawId}/tracks?app_name=${AUDIUS_APP_NAME}`).then((r) =>
          r.ok ? r.json() : null
        ),
      ]);

      if (!playlistRes?.data?.[0]) return null;
      const p = playlistRes.data[0];
      const songs: Song[] = (tracksRes?.data || [])
        .filter((t: AudiusRawTrack) => this.isPlayableTrack(t))
        .map((t: AudiusRawTrack) => this.mapTrackToSong(t));

      const artwork =
        p.artwork?.['480x480'] ||
        p.artwork?.['1000x1000'] ||
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80';

      return {
        id: `audius-playlist-${rawId}`,
        name: p.playlist_name,
        description: p.description,
        coverUrl: artwork,
        songs,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    } catch {
      return null;
    }
  }

  async getStreamUrl(song: Song): Promise<string> {
    const rawId = this.extractTrackId(song.id);
    if (!rawId) return '';

    const endpoint = `${this.baseUrl}/v1/tracks/${rawId}/stream?app_name=${AUDIUS_APP_NAME}`;
    try {
      const res = await fetch(`${endpoint}&no_redirect=true`);
      if (res.ok) {
        const json = await res.json();
        if (typeof json?.data === 'string' && json.data.startsWith('http')) {
          return json.data;
        }
      } else if (res.status === 401 || res.status === 403 || res.status === 404 || res.status === 410) {
        return '';
      }
    } catch {
      // Fall back to direct redirect endpoint if JSON lookup fails transiently
    }

    return endpoint;
  }

  canDownload(_song: Song): boolean {
    return true;
  }
}

export const audiusMusicProvider = new AudiusMusicProvider();
