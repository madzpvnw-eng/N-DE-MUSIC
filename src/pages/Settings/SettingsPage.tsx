import React, { useState } from 'react';
import {
  Settings,
  Radio,
  HardDrive,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Trash2,
  Volume2,
  Keyboard,
  Info,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { musicService } from '../../services/musicService';
import { YOUTUBE_TECHNICAL_ANALYSIS } from '../../services/youtubeMusicProvider';
import { useLibrary } from '../../store/libraryContext';
import { usePlayer } from '../../store/playerContext';
import { PWAInstallButton } from '../../components/PWAInstallButton';
import { BackgroundSettingsCard } from '../../components/BackgroundSettings/BackgroundSettingsCard';

interface SettingsPageProps {
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onShowToast }) => {
  const providers = musicService.getAllProviders();
  const [activeProviderId, setActiveProviderId] = useState(musicService.getActiveProvider().id);
  const [audioQuality, setAudioQuality] = useState<'normal' | 'high'>('high');
  const [showAnalysis, setShowAnalysis] = useState(false);

  const { storageUsage, clearHistory, removeDownload, downloadedSongs } = useLibrary();
  const { volume, setVolume } = usePlayer();

  const handleProviderChange = (id: string) => {
    musicService.setActiveProvider(id);
    setActiveProviderId(id);
    onShowToast('Music Provider Switched', `Active provider is now: ${id}`, 'info');
  };

  const handleClearAllDownloads = async () => {
    if (confirm('Delete all offline cached audio?')) {
      for (const song of downloadedSongs) {
        await removeDownload(song.id);
      }
      onShowToast('Downloads Cleared', 'Offline storage has been emptied.', 'info');
    }
  };

  const handleClearHistory = async () => {
    if (confirm('Clear all playback history?')) {
      await clearHistory();
      onShowToast('History Cleared', 'Your listening history was reset.', 'info');
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-4xl animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl sm:text-4xl font-black uppercase text-white tracking-tight flex items-center gap-3">
          <Settings className="w-7 h-7 text-[#7ee8a8]" />
          Settings & Engine
        </h1>
        <p className="text-xs sm:text-sm text-white/50 uppercase tracking-wider mt-1 font-medium">
          Playback parameters, audio provider engine, and system architecture.
        </p>
      </div>

      {/* SECTION 0: Background & Appearance Settings */}
      <BackgroundSettingsCard onShowToast={onShowToast} />

      {/* SECTION 1: Audio Provider Selection */}
      <section className="rounded-2xl bg-white/5 border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#7ee8a8]" />
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
              Audio Provider Engine
            </h2>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#7ee8a8]/10 text-[#7ee8a8] border border-[#7ee8a8]/30 font-bold">
            Abstraction Active
          </span>
        </div>

        <p className="text-xs text-white/60 leading-relaxed">
          NØDE MUSIC uses a modular provider interface to decouple UI components from streaming sources.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {providers.map((p) => {
            const isSelected = activeProviderId === p.id;
            return (
              <div
                key={p.id}
                onClick={() => handleProviderChange(p.id)}
                className={`flex flex-col justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-[#7ee8a8]/10 border-[#7ee8a8] text-white shadow-lg shadow-[#7ee8a8]/10'
                    : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20 hover:text-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <h3 className={`text-xs font-black uppercase tracking-wider ${isSelected ? 'text-[#7ee8a8]' : 'text-white'}`}>
                      {p.name}
                    </h3>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#7ee8a8] shrink-0" />}
                  </div>
                  <p className="text-[11px] text-white/50 leading-relaxed">{p.description}</p>
                </div>
                <div className="pt-3">
                  <span className="text-[9px] uppercase font-mono tracking-widest text-white/40">
                    ID: {p.id}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: YouTube Music Technical & Legal Analysis Accordion */}
      <section className="rounded-2xl bg-white/5 border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#7ee8a8]" />
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
              Compliance & Legal Architecture
            </h2>
          </div>
          <button
            onClick={() => setShowAnalysis(!showAnalysis)}
            className="text-xs text-[#7ee8a8] hover:underline font-bold uppercase tracking-wider"
          >
            {showAnalysis ? 'Hide Report' : 'View Report'}
          </button>
        </div>

        <p className="text-xs text-white/60 leading-relaxed">
          In strict adherence to ethical standards and official policies, NØDE MUSIC does not perform illegal scraping, cipher decryption, or DRM bypasses.
        </p>

        {showAnalysis && (
          <div className="space-y-3 pt-2 border-t border-white/10 animate-in fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <p className="font-bold uppercase tracking-wider text-white">1. Official API Availability</p>
                <p className="text-white/50 text-[11px] leading-relaxed">
                  {YOUTUBE_TECHNICAL_ANALYSIS.officialApiDetails}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <p className="font-bold uppercase tracking-wider text-white">2. Official Audio Streaming Support</p>
                <p className="text-white/50 text-[11px] leading-relaxed">
                  {YOUTUBE_TECHNICAL_ANALYSIS.audioStreamingDetails}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <p className="font-bold uppercase tracking-wider text-white">3. Direct HTML5 Browser Playback</p>
                <p className="text-white/50 text-[11px] leading-relaxed">
                  {YOUTUBE_TECHNICAL_ANALYSIS.browserDirectAudioDetails}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <p className="font-bold uppercase tracking-wider text-[#7ee8a8]">4. Terms of Service Restrictions</p>
                <p className="text-white/50 text-[11px] leading-relaxed">
                  {YOUTUBE_TECHNICAL_ANALYSIS.tosRestrictions}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <p className="font-bold uppercase tracking-wider text-white">5. Offline Downloads & DRM</p>
                <p className="text-white/50 text-[11px] leading-relaxed">
                  {YOUTUBE_TECHNICAL_ANALYSIS.offlineDownloadDetails} {YOUTUBE_TECHNICAL_ANALYSIS.drmProtection}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <p className="font-bold uppercase tracking-wider text-white">6. Architectural Resolution</p>
                <p className="text-white/60 text-[11px] leading-relaxed">
                  {YOUTUBE_TECHNICAL_ANALYSIS.architecturalResolution}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 3: Playback & Audio Controls */}
      <section className="rounded-2xl bg-white/5 border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-[#7ee8a8]" />
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
            Audio Quality & Playback
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-white/50">Streaming Bitrate</label>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAudioQuality('normal')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-black uppercase tracking-wider transition ${
                  audioQuality === 'normal'
                    ? 'border-white bg-white text-black shadow-lg shadow-white/10'
                    : 'border-white/10 bg-white/5 text-white/50 hover:text-white'
                }`}
              >
                Standard (160k)
              </button>
              <button
                onClick={() => setAudioQuality('high')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-black uppercase tracking-wider transition ${
                  audioQuality === 'high'
                    ? 'border-white bg-white text-black shadow-lg shadow-white/10'
                    : 'border-white/10 bg-white/5 text-white/50 hover:text-white'
                }`}
              >
                Lossless (320k)
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-white/50">Default Playback Volume</label>
            <div className="flex items-center gap-3 pt-2">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="music-slider flex-1"
              />
              <span className="text-xs font-mono text-white/60 w-10 text-right font-bold">
                {Math.round(volume * 100)}%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Storage, Cache, and Reset */}
      <section className="rounded-2xl bg-white/5 border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-[#7ee8a8]" />
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
            IndexedDB Local Storage & Caching
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-black/40 border border-white/10">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-white">Offline Audio Cache</p>
            <p className="text-[11px] text-white/50 mt-0.5">
              Utilizing <strong className="text-[#7ee8a8] font-mono">{storageUsage.formatted}</strong> across {storageUsage.trackCount} cached items.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearAllDownloads}
              className="px-3.5 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-rose-500/10 hover:border-rose-500/30 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-rose-400 transition"
            >
              Clear Blobs
            </button>
            <button
              onClick={handleClearHistory}
              className="px-3.5 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-[#7ee8a8]/10 hover:border-[#7ee8a8]/30 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-[#7ee8a8] transition"
            >
              Reset History
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 5: Keyboard Shortcuts Reference */}
      <section className="rounded-2xl bg-white/5 border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4 text-[#7ee8a8]" />
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
            Keyboard Shortcuts
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between">
            <span className="text-white/50 text-[11px] font-bold uppercase tracking-wider">Play / Pause</span>
            <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white border border-white/10">Space</kbd>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between">
            <span className="text-white/50 text-[11px] font-bold uppercase tracking-wider">Seek ±5s</span>
            <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white border border-white/10">← / →</kbd>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between">
            <span className="text-white/50 text-[11px] font-bold uppercase tracking-wider">Vol ±5%</span>
            <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white border border-white/10">↑ / ↓</kbd>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between">
            <span className="text-white/50 text-[11px] font-bold uppercase tracking-wider">Mute</span>
            <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white border border-white/10">M</kbd>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between">
            <span className="text-white/50 text-[11px] font-bold uppercase tracking-wider">Lyrics</span>
            <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white border border-white/10">L</kbd>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between">
            <span className="text-white/50 text-[11px] font-bold uppercase tracking-wider">Queue</span>
            <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white border border-white/10">Q</kbd>
          </div>
        </div>
      </section>

      {/* SECTION 6: App Info & PWA */}
      <section className="rounded-2xl bg-white/5 border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-sm font-black uppercase tracking-wider text-white">NØDE MUSIC</h3>
          <p className="text-xs text-white/50 font-medium">
            Progressive Web App • Built with React, Vite, HTML5 Web Audio & IndexedDB.
          </p>
        </div>

        <PWAInstallButton />
      </section>
    </div>
  );
};
