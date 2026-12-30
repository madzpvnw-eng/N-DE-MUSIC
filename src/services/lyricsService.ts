import { LyricLine, LyricsData } from '../types';

class LyricsService {
  /**
   * Find index of active line for given current playback seconds
   */
  getActiveIndex(lines: LyricLine[], currentTime: number): number {
    if (!lines || lines.length === 0) return -1;

    // Binary search or linear scan for the closest preceding line
    let activeIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (currentTime >= lines[i].time) {
        activeIdx = i;
      } else {
        break;
      }
    }
    return activeIdx;
  }

  /**
   * Parse an LRC formatted string into structured LyricLine[]
   * e.g. "[00:12.45] Starlight in the midnight sky"
   */
  parseLRC(lrcText: string): LyricLine[] {
    const lines = lrcText.split('\n');
    const result: LyricLine[] = [];
    const timeRegex = /\[(\d{2}):(\d{2}(?:\.\d{1,3})?)\](.*)/;

    for (const rawLine of lines) {
      const match = rawLine.trim().match(timeRegex);
      if (match) {
        const minutes = parseInt(match[1], 10);
        const seconds = parseFloat(match[2]);
        const text = match[3].trim();
        const totalSeconds = minutes * 60 + seconds;

        if (text) {
          result.push({ time: totalSeconds, text });
        }
      }
    }

    return result.sort((a, b) => a.time - b.time);
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
}

export const lyricsService = new LyricsService();
