import { MusicProvider, SearchResults, Song, Album, Artist, Playlist } from '../types';
import { storageService, LocalTrackRecord } from './storageService';

export class LocalMusicProvider implements MusicProvider {
  id = 'local';
  name = 'Device Music Library';
  description = 'Direct playback from your computer or phone audio files (.mp3, .wav, .ogg, .m4a) with zero cloud upload.';
  isAvailable = true;

  private objectUrls = new Map<string, string>();

  async search(query: string, filter: 'all' | 'songs' | 'albums' | 'artists' | 'playlists' = 'all'): Promise<SearchResults> {
    const songs = await this.getAllSongs();
    const q = query.toLowerCase().trim();

    if (!q) {
      return {
        songs: filter === 'all' || filter === 'songs' ? songs : [],
        albums: [],
        artists: [],
        playlists: [],
      };
    }

    const matchedSongs = songs.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.name.toLowerCase().includes(q) ||
        s.album.title.toLowerCase().includes(q)
    );

    return {
      songs: filter === 'all' || filter === 'songs' ? matchedSongs : [],
      albums: [],
      artists: [],
      playlists: [],
    };
  }

  async getSong(id: string): Promise<Song | null> {
    const songs = await this.getAllSongs();
    return songs.find((s) => s.id === id) || null;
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

  hasActiveObjectUrl(url: string): boolean {
    for (const activeUrl of this.objectUrls.values()) {
      if (activeUrl === url) return true;
    }
    return false;
  }

  async getStreamUrl(song: Song): Promise<string> {
    const cached = this.objectUrls.get(song.id);
    if (cached) return cached;

    if (song.fileBlob instanceof Blob && song.fileBlob.size > 0) {
      const url = URL.createObjectURL(song.fileBlob);
      this.objectUrls.set(song.id, url);
      return url;
    }

    try {
      const record = await storageService.getLocalTrack(song.id);
      if (record?.audioBlob instanceof Blob && record.audioBlob.size > 0) {
        const url = URL.createObjectURL(record.audioBlob);
        this.objectUrls.set(song.id, url);
        return url;
      }
    } catch {
      // ignore IndexedDB lookup failure
    }

    // Never return a stale blob: URL from a previous session
    if (song.streamUrl && !song.streamUrl.startsWith('blob:')) {
      return song.streamUrl;
    }
    return '';
  }

  canDownload(_song: Song): boolean {
    return true; // Already on user's device
  }

  async getAllSongs(): Promise<Song[]> {
    const records = await storageService.getAllLocalTracks();
    return records.map((record) => {
      let streamUrl = this.objectUrls.get(record.id);
      if (!streamUrl) {
        streamUrl = URL.createObjectURL(record.audioBlob);
        this.objectUrls.set(record.id, streamUrl);
      }

      return {
        ...record.song,
        streamUrl,
        fileBlob: record.audioBlob,
      };
    });
  }

  /**
   * Process and import files selected by the user
   */
  async importFiles(files: FileList | File[]): Promise<Song[]> {
    const importedSongs: Song[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|aac|flac)$/i)) {
        continue;
      }

      try {
        const duration = await this.getAudioDuration(file);
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
        
        // Parse Title & Artist from standard format "Artist - Title" if present
        let title = nameWithoutExt;
        let artistName = 'Local Artist';
        if (nameWithoutExt.includes(' - ')) {
          const parts = nameWithoutExt.split(' - ');
          artistName = parts[0].trim();
          title = parts.slice(1).join(' - ').trim();
        }

        const songId = `local-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
        const localSong: Song = {
          id: songId,
          title: title || 'Untitled Track',
          artist: {
            id: `artist-local-${artistName.toLowerCase().replace(/\s+/g, '-')}`,
            name: artistName,
          },
          album: {
            id: 'album-local-collection',
            title: 'Local Audio Library',
            artwork: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
            year: new Date().getFullYear(),
          },
          duration: Math.round(duration) || 180,
          streamUrl: '',
          source: 'local',
          canDownload: true,
          genre: 'Local Audio',
          bitrate: `${Math.round(file.size / (duration || 180) / 128)} kbps`,
          fileBlob: file,
        };

        const record: LocalTrackRecord = {
          id: songId,
          song: localSong,
          audioBlob: file,
          addedAt: Date.now(),
          fileName: file.name,
        };

        await storageService.saveLocalTrack(record);
        
        // Generate playback URL
        const streamUrl = URL.createObjectURL(file);
        this.objectUrls.set(songId, streamUrl);
        localSong.streamUrl = streamUrl;

        importedSongs.push(localSong);
      } catch (err) {
        console.error('Error importing audio file:', file.name, err);
      }
    }

    return importedSongs;
  }

  async removeLocalSong(songId: string): Promise<void> {
    const url = this.objectUrls.get(songId);
    if (url) {
      URL.revokeObjectURL(url);
      this.objectUrls.delete(songId);
    }
    await storageService.removeLocalTrack(songId);
  }

  private getAudioDuration(file: File): Promise<number> {
    return new Promise((resolve) => {
      const audio = document.createElement('audio');
      const tempUrl = URL.createObjectURL(file);
      audio.src = tempUrl;
      audio.preload = 'metadata';

      audio.onloadedmetadata = () => {
        URL.revokeObjectURL(tempUrl);
        resolve(audio.duration || 180);
      };

      audio.onerror = () => {
        URL.revokeObjectURL(tempUrl);
        resolve(180);
      };
    });
  }
}

export const localMusicProvider = new LocalMusicProvider();
