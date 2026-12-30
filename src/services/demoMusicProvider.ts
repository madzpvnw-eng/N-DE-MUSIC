import { MusicProvider, SearchResults, Song, Album, Artist, Playlist } from '../types';
import { DEMO_SONGS, DEMO_ALBUMS, DEMO_ARTISTS, DEMO_PLAYLISTS } from '../data/demoCatalog';

export class DemoMusicProvider implements MusicProvider {
  id = 'demo';
  name = 'NØDE Curated Catalog';
  description = 'High-fidelity royalty-free tracks with synced timestamped lyrics and offline download support.';
  isAvailable = true;

  async search(query: string, filter: 'all' | 'songs' | 'albums' | 'artists' | 'playlists' = 'all'): Promise<SearchResults> {
    const q = query.toLowerCase().trim();
    if (!q) {
      return {
        songs: DEMO_SONGS.slice(0, 5),
        albums: DEMO_ALBUMS,
        artists: DEMO_ARTISTS,
        playlists: DEMO_PLAYLISTS,
      };
    }

    const matchedSongs = DEMO_SONGS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.name.toLowerCase().includes(q) ||
        s.album.title.toLowerCase().includes(q) ||
        (s.genre && s.genre.toLowerCase().includes(q))
    );

    const matchedAlbums = DEMO_ALBUMS.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.artist.name.toLowerCase().includes(q) ||
        (a.genre && a.genre.toLowerCase().includes(q))
    );

    const matchedArtists = DEMO_ARTISTS.filter(
      (ar) => ar.name.toLowerCase().includes(q) || (ar.bio && ar.bio.toLowerCase().includes(q))
    );

    const matchedPlaylists = DEMO_PLAYLISTS.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q))
    );

    return {
      songs: filter === 'all' || filter === 'songs' ? matchedSongs : [],
      albums: filter === 'all' || filter === 'albums' ? matchedAlbums : [],
      artists: filter === 'all' || filter === 'artists' ? matchedArtists : [],
      playlists: filter === 'all' || filter === 'playlists' ? matchedPlaylists : [],
    };
  }

  async getSong(id: string): Promise<Song | null> {
    return DEMO_SONGS.find((s) => s.id === id) || null;
  }

  async getAlbum(id: string): Promise<Album | null> {
    return DEMO_ALBUMS.find((a) => a.id === id) || null;
  }

  async getArtist(id: string): Promise<Artist | null> {
    return DEMO_ARTISTS.find((a) => a.id === id) || null;
  }

  async getPlaylist(id: string): Promise<Playlist | null> {
    return DEMO_PLAYLISTS.find((p) => p.id === id) || null;
  }

  async getStreamUrl(song: Song): Promise<string> {
    return song.streamUrl;
  }

  canDownload(song: Song): boolean {
    return song.canDownload !== false;
  }
}

export const demoMusicProvider = new DemoMusicProvider();
