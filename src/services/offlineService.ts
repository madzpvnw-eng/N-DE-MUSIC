import { Song } from '../types';
import { storageService, DownloadedTrackRecord } from './storageService';

class OfflineService {
  private objectUrlCache = new Map<string, string>();

  async isDownloaded(songId: string): Promise<boolean> {
    const record = await storageService.getDownload(songId);
    return !!record;
  }

  async download(song: Song): Promise<{ success: boolean; message: string }> {
    if (!song.canDownload) {
      return {
        success: false,
        message: 'Offline playback is not available for this source.',
      };
    }

    try {
      const existing = await storageService.getDownload(song.id);
      if (existing) {
        return { success: true, message: 'Already downloaded.' };
      }

      // If song is local or already has a fileBlob
      let blob: Blob;
      if (song.fileBlob) {
        blob = song.fileBlob;
      } else {
        const response = await fetch(song.streamUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch audio stream (${response.status})`);
        }
        blob = await response.blob();
      }

      const record: DownloadedTrackRecord = {
        id: song.id,
        song: {
          ...song,
          streamUrl: song.streamUrl.startsWith('blob:') ? '' : song.streamUrl,
        },
        audioBlob: blob,
        downloadedAt: Date.now(),
        sizeBytes: blob.size,
      };

      await storageService.saveDownload(record);
      return { success: true, message: 'Downloaded for offline playback.' };
    } catch (err: any) {
      console.error('Offline download failed:', err);
      return {
        success: false,
        message: err.message || 'Failed to download track for offline listening.',
      };
    }
  }

  hasActiveObjectUrl(url: string): boolean {
    for (const activeUrl of this.objectUrlCache.values()) {
      if (activeUrl === url) return true;
    }
    return false;
  }

  async getPlaybackUrl(songId: string): Promise<string | null> {
    const existing = this.objectUrlCache.get(songId);
    if (existing) return existing;

    try {
      const record = await storageService.getDownload(songId);
      if (record?.audioBlob instanceof Blob && record.audioBlob.size > 0) {
        const playbackUrl = URL.createObjectURL(record.audioBlob);
        this.objectUrlCache.set(songId, playbackUrl);
        return playbackUrl;
      }
    } catch {
      // ignore IndexedDB read errors
    }
    return null;
  }

  async remove(songId: string): Promise<void> {
    const existingUrl = this.objectUrlCache.get(songId);
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
      this.objectUrlCache.delete(songId);
    }
    await storageService.removeDownload(songId);
  }

  async getDownloadedSongs(): Promise<Song[]> {
    const records = await storageService.getAllDownloads();
    return records.map((record) => {
      let playbackUrl = this.objectUrlCache.get(record.id);
      if (!playbackUrl) {
        playbackUrl = URL.createObjectURL(record.audioBlob);
        this.objectUrlCache.set(record.id, playbackUrl);
      }

      return {
        ...record.song,
        streamUrl: playbackUrl,
        fileBlob: record.audioBlob,
      };
    });
  }

  async getStorageUsage(): Promise<{ totalBytes: number; formatted: string; trackCount: number }> {
    const records = await storageService.getAllDownloads();
    const totalBytes = records.reduce((acc, r) => acc + (r.sizeBytes || 0), 0);
    const mb = totalBytes / (1024 * 1024);
    const formatted = mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(2)} MB`;

    return {
      totalBytes,
      formatted,
      trackCount: records.length,
    };
  }

  async clearDownloads(): Promise<void> {
    for (const url of this.objectUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.objectUrlCache.clear();
    await storageService.clearAllDownloads();
  }
}

export const offlineService = new OfflineService();
