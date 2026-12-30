import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { youtubeMusicProvider, YouTubeQuotaInfo } from '../services/youtubeMusicProvider';

function formatResetTime(timestamp: number | null): string | null {
  if (!timestamp) return null;
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    }).format(new Date(timestamp));
  } catch {
    return null;
  }
}

export const YouTubeQuotaBanner: React.FC = () => {
  const [quotaInfo, setQuotaInfo] = useState<YouTubeQuotaInfo | null>(null);
  const [dismissedUntil, setDismissedUntil] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    youtubeMusicProvider.fetchStatusInfo(true).then((info) => {
      if (mounted) setQuotaInfo(info);
    });

    const handleUpdate = (event: Event) => {
      const detail = (event as CustomEvent<YouTubeQuotaInfo>).detail;
      if (detail && mounted) {
        setQuotaInfo(detail);
        if (detail.quotaExhausted && detail.quotaResetAt !== dismissedUntil) {
          setDismissedUntil(null);
        }
      }
    };

    window.addEventListener('youtube-quota-updated', handleUpdate);
    // Periodically re-check every 5 minutes so all open users see quota status updates
    const interval = window.setInterval(() => {
      youtubeMusicProvider.fetchStatusInfo(true).then((info) => {
        if (mounted) setQuotaInfo(info);
      });
    }, 5 * 60 * 1000);

    return () => {
      mounted = false;
      window.removeEventListener('youtube-quota-updated', handleUpdate);
      window.clearInterval(interval);
    };
  }, [dismissedUntil]);

  if (!quotaInfo?.quotaExhausted) return null;
  if (dismissedUntil && quotaInfo.quotaResetAt === dismissedUntil) return null;

  const resetLabel = formatResetTime(quotaInfo.quotaResetAt);

  return (
    <div className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-xs text-amber-100 shadow-lg">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5 leading-relaxed">
          <p className="font-bold uppercase tracking-wide text-amber-300">
            Kuota pencarian YouTube harian sedang habis
          </p>
          <p className="text-amber-100/80">
            {resetLabel ? `Reset otomatis sekitar ${resetLabel}. ` : ''}
            Lagu yang sudah tersimpan di <strong>Favorit / Playlist / Riwayat</strong>, file lokal, dan <strong>Audius Cloud</strong> tetap bisa diputar gratis tanpa kuota.
          </p>
        </div>
      </div>

      <button
        onClick={() => setDismissedUntil(quotaInfo.quotaResetAt || Date.now())}
        className="p-1 rounded-lg text-amber-300/60 hover:text-amber-200 hover:bg-amber-500/10 transition shrink-0"
        title="Tutup pemberitahuan"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
