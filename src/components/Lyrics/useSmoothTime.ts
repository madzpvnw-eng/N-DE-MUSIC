import { useEffect, useRef, useState } from 'react';

/**
 * Interpolates playback time at 60fps between discrete player progress ticks
 * (e.g. YouTube IFrame API polling every ~250ms), so word-by-word lyric sweeps
 * glide continuously instead of stepping.
 */
export function useSmoothTime(
  currentTime: number,
  isPlaying: boolean,
  duration: number
): number {
  const [smoothTime, setSmoothTime] = useState(currentTime);
  const anchorRef = useRef<{ mediaTime: number; perfTime: number }>({
    mediaTime: currentTime,
    perfTime: typeof performance !== 'undefined' ? performance.now() : 0,
  });

  // Sync anchor on incoming player updates
  useEffect(() => {
    const now = performance.now();
    anchorRef.current = { mediaTime: currentTime, perfTime: now };
    if (!isPlaying) {
      setSmoothTime(currentTime);
    }
  }, [currentTime, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    const tick = () => {
      const elapsedSec = (performance.now() - anchorRef.current.perfTime) / 1000;
      const estimated = anchorRef.current.mediaTime + Math.max(0, elapsedSec);
      const clamped = duration > 0 ? Math.min(duration, estimated) : estimated;
      setSmoothTime(clamped);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, duration]);

  return smoothTime;
}

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

/**
 * Splits a lyric line into words with character-weighted timings so longer
 * words stay highlighted proportionally longer.
 */
export function getLineWordTimings(
  text: string,
  lineStart: number,
  lineEnd: number
): WordTiming[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  // Finish the visual sweep slightly before the next line starts for a crisp breath
  const rawSpan = Math.max(0.8, lineEnd - lineStart);
  const effectiveSpan = Math.max(0.6, rawSpan * 0.92);

  const weights = words.map((w) => Math.max(1.6, w.length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cursor = lineStart;
  return words.map((word, idx) => {
    const share = (weights[idx] / totalWeight) * effectiveSpan;
    const start = cursor;
    const end = cursor + share;
    cursor = end;
    return { word, start, end };
  });
}

export function getLineWindow(
  lines: Array<{ time: number; text: string }>,
  idx: number,
  songDuration: number
): { start: number; end: number } {
  const start = lines[idx]?.time ?? 0;
  const nextStart =
    idx + 1 < lines.length
      ? lines[idx + 1].time
      : Math.max(start + 4, songDuration || start + 4);
  return { start, end: Math.max(start + 0.8, nextStart) };
}
