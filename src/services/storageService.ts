import { Song, Playlist, HistoryItem, UserSettings } from '../types';

const DB_NAME = 'node_music_db';
const DB_VERSION = 2;

const STORES = {
  FAVORITES: 'favorites',
  PLAYLISTS: 'playlists',
  HISTORY: 'history',
  DOWNLOADS: 'downloads',
  LOCAL_MUSIC: 'local_music',
};

export interface DownloadedTrackRecord {
  id: string;
  song: Song;
  audioBlob: Blob;
  downloadedAt: number;
  sizeBytes: number;
}

export interface LocalTrackRecord {
  id: string;
  song: Song;
  audioBlob: Blob;
  addedAt: number;
  fileName: string;
}

class StorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        return reject(new Error('IndexedDB not supported'));
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORES.FAVORITES)) {
          db.createObjectStore(STORES.FAVORITES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.PLAYLISTS)) {
          db.createObjectStore(STORES.PLAYLISTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.HISTORY)) {
          db.createObjectStore(STORES.HISTORY, { keyPath: 'song.id' });
        }
        if (!db.objectStoreNames.contains(STORES.DOWNLOADS)) {
          db.createObjectStore(STORES.DOWNLOADS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.LOCAL_MUSIC)) {
          db.createObjectStore(STORES.LOCAL_MUSIC, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  // --- LOCAL STORAGE (Settings & Player Config) ---
  getSettings(): UserSettings {
    const defaults: UserSettings = {
      theme: 'dark',
      volume: 0.8,
      repeatMode: 'all',
      shuffle: false,
      activeProvider: 'audius',
      crossfade: false,
      gapless: true,
      audioQuality: 'high',
    };

    try {
      const stored = localStorage.getItem('node_music_settings');
      if (stored) {
        return { ...defaults, ...JSON.parse(stored) };
      }
    } catch {
      // ignore
    }
    return defaults;
  }

  saveSettings(settings: UserSettings): void {
    try {
      localStorage.setItem('node_music_settings', JSON.stringify(settings));
    } catch {
      // ignore
    }
  }

  // --- FAVORITES (LIKED SONGS) ---
  async getFavorites(): Promise<Song[]> {
    try {
      const db = await this.getDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORES.FAVORITES, 'readonly');
        const store = tx.objectStore(STORES.FAVORITES);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  }

  async isFavorite(songId: string): Promise<boolean> {
    try {
      const db = await this.getDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORES.FAVORITES, 'readonly');
        const store = tx.objectStore(STORES.FAVORITES);
        const req = store.get(songId);
        req.onsuccess = () => resolve(!!req.result);
        req.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  async addFavorite(song: Song): Promise<void> {
    try {
      const db = await this.getDB();
      const tx = db.transaction(STORES.FAVORITES, 'readwrite');
      tx.objectStore(STORES.FAVORITES).put(song);
    } catch {
      // ignore
    }
  }

  async removeFavorite(songId: string): Promise<void> {
    try {
      const db = await this.getDB();
      const tx = db.transaction(STORES.FAVORITES, 'readwrite');
      tx.objectStore(STORES.FAVORITES).delete(songId);
    } catch {
      // ignore
    }
  }

  // --- PLAYLISTS ---
  async getPlaylists(): Promise<Playlist[]> {
    try {
      const db = await this.getDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORES.PLAYLISTS, 'readonly');
        const store = tx.objectStore(STORES.PLAYLISTS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  }

  async savePlaylist(playlist: Playlist): Promise<void> {
    try {
      const db = await this.getDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORES.PLAYLISTS, 'readwrite');
        tx.objectStore(STORES.PLAYLISTS).put(playlist);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore
    }
  }

  async deletePlaylist(id: string): Promise<void> {
    try {
      const db = await this.getDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORES.PLAYLISTS, 'readwrite');
        tx.objectStore(STORES.PLAYLISTS).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore
    }
  }

  // --- HISTORY ---
  async getHistory(): Promise<HistoryItem[]> {
    try {
      const db = await this.getDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORES.HISTORY, 'readonly');
        const store = tx.objectStore(STORES.HISTORY);
        const req = store.getAll();
        req.onsuccess = () => {
          const items: HistoryItem[] = req.result || [];
          items.sort((a, b) => b.playedAt - a.playedAt);
          resolve(items.slice(0, 50));
        };
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  }

  async addHistory(song: Song): Promise<void> {
    try {
      const db = await this.getDB();
      const tx = db.transaction(STORES.HISTORY, 'readwrite');
      tx.objectStore(STORES.HISTORY).put({
        song,
        playedAt: Date.now(),
      });
    } catch {
      // ignore
    }
  }

  async clearHistory(): Promise<void> {
    try {
      const db = await this.getDB();
      const tx = db.transaction(STORES.HISTORY, 'readwrite');
      tx.objectStore(STORES.HISTORY).clear();
    } catch {
      // ignore
    }
  }

  // --- DOWNLOADS (IndexedDB Blob Storage) ---
  async saveDownload(record: DownloadedTrackRecord): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DOWNLOADS, 'readwrite');
      const store = tx.objectStore(STORES.DOWNLOADS);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async getDownload(songId: string): Promise<DownloadedTrackRecord | null> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.DOWNLOADS, 'readonly');
      const store = tx.objectStore(STORES.DOWNLOADS);
      const req = store.get(songId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async getAllDownloads(): Promise<DownloadedTrackRecord[]> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.DOWNLOADS, 'readonly');
      const store = tx.objectStore(STORES.DOWNLOADS);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async removeDownload(songId: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DOWNLOADS, 'readwrite');
      const store = tx.objectStore(STORES.DOWNLOADS);
      const req = store.delete(songId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async clearAllDownloads(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DOWNLOADS, 'readwrite');
      const store = tx.objectStore(STORES.DOWNLOADS);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- LOCAL MUSIC ---
  async saveLocalTrack(record: LocalTrackRecord): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.LOCAL_MUSIC, 'readwrite');
      const store = tx.objectStore(STORES.LOCAL_MUSIC);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async getLocalTrack(id: string): Promise<LocalTrackRecord | null> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.LOCAL_MUSIC, 'readonly');
      const store = tx.objectStore(STORES.LOCAL_MUSIC);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async getAllLocalTracks(): Promise<LocalTrackRecord[]> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.LOCAL_MUSIC, 'readonly');
      const store = tx.objectStore(STORES.LOCAL_MUSIC);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async removeLocalTrack(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.LOCAL_MUSIC, 'readwrite');
      const store = tx.objectStore(STORES.LOCAL_MUSIC);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }
}

export const storageService = new StorageService();
