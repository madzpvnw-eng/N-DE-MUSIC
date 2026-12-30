import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Song, Playlist, HistoryItem } from '../types';
import { storageService } from '../services/storageService';
import { offlineService } from '../services/offlineService';
import { localMusicProvider } from '../services/localMusicProvider';
import { DEMO_PLAYLISTS } from '../data/demoCatalog';

interface LibraryContextType {
  likedSongs: Song[];
  playlists: Playlist[];
  history: HistoryItem[];
  downloadedSongs: Song[];
  localSongs: Song[];
  isFavorite: (songId: string) => boolean;
  toggleFavorite: (song: Song) => Promise<void>;
  createPlaylist: (name: string, description?: string) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  renamePlaylist: (id: string, name: string, description?: string) => Promise<void>;
  addSongToPlaylist: (playlistId: string, song: Song) => Promise<void>;
  removeSongFromPlaylist: (playlistId: string, songId: string) => Promise<void>;
  downloadSong: (song: Song) => Promise<{ success: boolean; message: string }>;
  removeDownload: (songId: string) => Promise<void>;
  isDownloaded: (songId: string) => boolean;
  importLocalFiles: (files: FileList | File[]) => Promise<Song[]>;
  removeLocalSong: (songId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  refreshLibrary: () => Promise<void>;
  storageUsage: { totalBytes: number; formatted: string; trackCount: number };
}

const LibraryContext = createContext<LibraryContextType | null>(null);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const playlistsRef = React.useRef<Playlist[]>([]);
  playlistsRef.current = playlists;
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [downloadedSongs, setDownloadedSongs] = useState<Song[]>([]);
  const [localSongs, setLocalSongs] = useState<Song[]>([]);
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());
  const [storageUsage, setStorageUsage] = useState({ totalBytes: 0, formatted: '0 MB', trackCount: 0 });

  const DEFAULT_PLAYLIST_COVER =
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80';

  const sanitizeSongForStorage = (song: Song): Song => ({
    ...song,
    streamUrl: song.streamUrl && song.streamUrl.startsWith('blob:') ? '' : song.streamUrl,
    fileBlob: undefined,
  });

  const loadData = useCallback(async () => {
    try {
      const [favs, storedPlaylists, hist, dlSongs, locSongs, usage] = await Promise.all([
        storageService.getFavorites(),
        storageService.getPlaylists(),
        storageService.getHistory(),
        offlineService.getDownloadedSongs(),
        localMusicProvider.getAllSongs(),
        offlineService.getStorageUsage(),
      ]);

      setLikedSongs(favs);

      // Seed demo playlists only once on first launch
      const hasSeeded = (() => {
        try {
          return localStorage.getItem('node_music_playlists_seeded') === '1';
        } catch {
          return false;
        }
      })();

      if ((!storedPlaylists || storedPlaylists.length === 0) && !hasSeeded) {
        for (const dp of DEMO_PLAYLISTS) {
          await storageService.savePlaylist(dp);
        }
        try {
          localStorage.setItem('node_music_playlists_seeded', '1');
        } catch {
          // ignore
        }
        setPlaylists(DEMO_PLAYLISTS);
      } else {
        const sorted = [...(storedPlaylists || [])].sort(
          (a, b) => (b.isCustom ? 1 : 0) - (a.isCustom ? 1 : 0) || b.updatedAt - a.updatedAt
        );
        setPlaylists(sorted);
        if (sorted.length > 0 && !hasSeeded) {
          try {
            localStorage.setItem('node_music_playlists_seeded', '1');
          } catch {
            // ignore
          }
        }
      }

      setHistory(hist);
      setDownloadedSongs(dlSongs);
      setDownloadedIds(new Set(dlSongs.map((s) => s.id)));
      setLocalSongs(locSongs);
      setStorageUsage(usage);
    } catch (err) {
      console.error('Error loading library data from IndexedDB:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isFavorite = useCallback(
    (songId: string) => {
      return likedSongs.some((s) => s.id === songId);
    },
    [likedSongs]
  );

  const toggleFavorite = async (song: Song) => {
    const exists = isFavorite(song.id);
    if (exists) {
      await storageService.removeFavorite(song.id);
      setLikedSongs((prev) => prev.filter((s) => s.id !== song.id));
    } else {
      const cleanSong = sanitizeSongForStorage(song);
      await storageService.addFavorite(cleanSong);
      setLikedSongs((prev) => [cleanSong, ...prev]);
    }
  };

  const createPlaylist = async (name: string, description: string = ''): Promise<Playlist> => {
    const newPlaylist: Playlist = {
      id: `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim() || 'Playlist Tanpa Judul',
      description: description.trim(),
      coverUrl: DEFAULT_PLAYLIST_COVER,
      songs: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isCustom: true,
    };

    try {
      localStorage.setItem('node_music_playlists_seeded', '1');
    } catch {
      // ignore
    }
    playlistsRef.current = [newPlaylist, ...playlistsRef.current];
    setPlaylists(playlistsRef.current);
    await storageService.savePlaylist(newPlaylist);
    return newPlaylist;
  };

  const deletePlaylist = async (id: string) => {
    playlistsRef.current = playlistsRef.current.filter((p) => p.id !== id);
    setPlaylists(playlistsRef.current);
    await storageService.deletePlaylist(id);
  };

  const renamePlaylist = async (id: string, name: string, description?: string) => {
    const target = playlistsRef.current.find((p) => p.id === id);
    if (!target) return;

    const updated: Playlist = {
      ...target,
      name: name.trim() || target.name,
      description: description !== undefined ? description.trim() : target.description,
      updatedAt: Date.now(),
    };

    playlistsRef.current = playlistsRef.current.map((p) => (p.id === id ? updated : p));
    setPlaylists(playlistsRef.current);
    await storageService.savePlaylist(updated);
  };

  const addSongToPlaylist = async (playlistId: string, song: Song) => {
    const target = playlistsRef.current.find((p) => p.id === playlistId);
    if (!target) return;

    if (target.songs.some((s) => s.id === song.id)) {
      return; // already in playlist
    }

    const cleanSong = sanitizeSongForStorage(song);
    const updated: Playlist = {
      ...target,
      songs: [...target.songs, cleanSong],
      coverUrl: target.songs.length === 0 && cleanSong.album.artwork ? cleanSong.album.artwork : target.coverUrl,
      updatedAt: Date.now(),
    };

    playlistsRef.current = playlistsRef.current.map((p) => (p.id === playlistId ? updated : p));
    setPlaylists(playlistsRef.current);
    await storageService.savePlaylist(updated);
  };

  const removeSongFromPlaylist = async (playlistId: string, songId: string) => {
    const target = playlistsRef.current.find((p) => p.id === playlistId);
    if (!target) return;

    const remainingSongs = target.songs.filter((s) => s.id !== songId);
    const updated: Playlist = {
      ...target,
      songs: remainingSongs,
      coverUrl:
        remainingSongs.length === 0
          ? DEFAULT_PLAYLIST_COVER
          : remainingSongs[0].album.artwork || target.coverUrl,
      updatedAt: Date.now(),
    };

    playlistsRef.current = playlistsRef.current.map((p) => (p.id === playlistId ? updated : p));
    setPlaylists(playlistsRef.current);
    await storageService.savePlaylist(updated);
  };

  const downloadSong = async (song: Song) => {
    const res = await offlineService.download(song);
    if (res.success) {
      const [dlSongs, usage] = await Promise.all([
        offlineService.getDownloadedSongs(),
        offlineService.getStorageUsage(),
      ]);
      setDownloadedSongs(dlSongs);
      setDownloadedIds(new Set(dlSongs.map((s) => s.id)));
      setStorageUsage(usage);
    }
    return res;
  };

  const removeDownload = async (songId: string) => {
    await offlineService.remove(songId);
    const [dlSongs, usage] = await Promise.all([
      offlineService.getDownloadedSongs(),
      offlineService.getStorageUsage(),
    ]);
    setDownloadedSongs(dlSongs);
    setDownloadedIds(new Set(dlSongs.map((s) => s.id)));
    setStorageUsage(usage);
  };

  const isDownloaded = useCallback(
    (songId: string) => {
      return downloadedIds.has(songId);
    },
    [downloadedIds]
  );

  const importLocalFiles = async (files: FileList | File[]) => {
    const imported = await localMusicProvider.importFiles(files);
    const locSongs = await localMusicProvider.getAllSongs();
    setLocalSongs(locSongs);
    return imported;
  };

  const removeLocalSong = async (songId: string) => {
    await localMusicProvider.removeLocalSong(songId);
    const locSongs = await localMusicProvider.getAllSongs();
    setLocalSongs(locSongs);
  };

  const clearHistory = async () => {
    await storageService.clearHistory();
    setHistory([]);
  };

  const refreshLibrary = async () => {
    await loadData();
  };

  return (
    <LibraryContext.Provider
      value={{
        likedSongs,
        playlists,
        history,
        downloadedSongs,
        localSongs,
        isFavorite,
        toggleFavorite,
        createPlaylist,
        deletePlaylist,
        renamePlaylist,
        addSongToPlaylist,
        removeSongFromPlaylist,
        downloadSong,
        removeDownload,
        isDownloaded,
        importLocalFiles,
        removeLocalSong,
        clearHistory,
        refreshLibrary,
        storageUsage,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = (): LibraryContextType => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
};
