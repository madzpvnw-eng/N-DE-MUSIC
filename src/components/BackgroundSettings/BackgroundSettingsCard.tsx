import React, { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Palette,
  Disc3,
  Upload,
  Link2,
  RotateCcw,
  Check,
  Trash2,
  Sparkles,
  Sun,
  Moon,
  Droplets,
} from 'lucide-react';
import {
  BackgroundMode,
  GlassStyle,
  GRADIENT_PRESETS,
  WALLPAPER_PRESETS,
  compressImageFileToDataUrl,
  useAppearance,
} from '../../store/appearanceContext';
import { usePlayer } from '../../store/playerContext';

interface BackgroundSettingsCardProps {
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

const MODE_OPTIONS: Array<{ id: BackgroundMode; label: string; icon: React.ReactNode }> = [
  { id: 'preset', label: 'Wallpaper', icon: <ImageIcon className="w-3.5 h-3.5" /> },
  { id: 'gradient', label: 'Gradasi', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'artwork', label: 'Sampul Lagu', icon: <Disc3 className="w-3.5 h-3.5" /> },
  { id: 'custom', label: 'Kustom', icon: <Upload className="w-3.5 h-3.5" /> },
];

const GLASS_OPTIONS: Array<{ id: GlassStyle; label: string; desc: string }> = [
  { id: 'light', label: 'Terang', desc: 'Kaca bening' },
  { id: 'balanced', label: 'Seimbang', desc: 'Default Apple' },
  { id: 'deep', label: 'Pekat', desc: 'Kontras tinggi' },
];

export const BackgroundSettingsCard: React.FC<BackgroundSettingsCardProps> = ({ onShowToast }) => {
  const {
    settings,
    updateSettings,
    resetSettings,
    setCustomImage,
    clearCustomImage,
    activePreset,
    activeGradient,
  } = useAppearance();
  const { currentSong } = usePlayer();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const previewArtwork = currentSong?.album?.artwork || activePreset.src;
  const previewImageSrc =
    settings.mode === 'custom' && settings.customImageUrl
      ? settings.customImageUrl
      : settings.mode === 'artwork'
      ? previewArtwork
      : settings.mode === 'preset'
      ? activePreset.src
      : null;

  const previewBlur =
    settings.mode === 'artwork' ? Math.max(settings.blur, 18) : settings.blur;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      const res = setCustomImage(dataUrl, file.name);
      if (res.success) {
        onShowToast('Background Diperbarui', `Menggunakan gambar "${file.name}".`, 'success');
      } else {
        onShowToast('Gagal Menyimpan Gambar', res.error || 'Coba gambar lain.', 'error');
      }
    } catch (err: any) {
      onShowToast('Upload Gagal', err?.message || 'File tidak dapat diproses.', 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const res = setCustomImage(urlInput.trim(), 'Gambar dari URL');
    if (res.success) {
      setUrlInput('');
      onShowToast('Background Diperbarui', 'URL gambar berhasil diterapkan.', 'success');
    } else {
      onShowToast('URL Tidak Valid', res.error || 'Pastikan link gambar diawali https://', 'error');
    }
  };

  const handleReset = () => {
    resetSettings();
    onShowToast('Background Direset', 'Kembali ke tampilan default Apple Glass.', 'info');
  };

  return (
    <section
      id="background-settings"
      className="apple-glass-card rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#7ee8a8]/15 border border-[#7ee8a8]/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-[#7ee8a8]" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-white">
              Pengaturan Background
            </h2>
            <p className="text-[11px] text-white/55">
              Sesuaikan wallpaper, gradasi, efek blur, dan kejernihan kaca.
            </p>
          </div>
        </div>

        <button
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white/75 hover:text-white transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Default
        </button>
      </div>

      {/* Live Preview Mini Window */}
      <div className="relative h-36 sm:h-40 rounded-2xl overflow-hidden border border-white/20 shadow-inner">
        {settings.mode === 'gradient' ? (
          <div
            className="absolute inset-0 transition-all duration-300"
            style={{
              background: activeGradient.css,
              filter: `blur(${settings.blur}px) brightness(${settings.brightness}%)`,
              transform: `scale(${1 + settings.blur * 0.005})`,
            }}
          />
        ) : (
          <img
            src={previewImageSrc || activePreset.src}
            alt="Preview background"
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (e.currentTarget.src !== activePreset.src) {
                e.currentTarget.src = activePreset.src;
              }
            }}
            className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-300"
            style={{
              filter: `blur(${previewBlur}px) brightness(${settings.brightness}%)`,
              transform: `scale(${1 + previewBlur * 0.006})`,
            }}
          />
        )}

        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            backgroundColor: '#050c12',
            opacity: settings.dim / 100,
          }}
        />

        {/* Mini Glass Window Preview */}
        <div className="relative z-10 h-full w-full flex items-center justify-center p-4">
          <div
            className="w-full max-w-md h-full rounded-xl flex overflow-hidden border border-white/25 backdrop-blur-xl shadow-2xl"
            style={{ background: 'var(--glass-window-bg)' }}
          >
            <div
              className="w-16 sm:w-20 h-full border-r border-white/15 p-2 flex flex-col gap-1.5"
              style={{ background: 'var(--glass-sidebar-bg)' }}
            >
              <div className="h-2 w-10 rounded-full bg-white/60" />
              <div className="h-1.5 w-full rounded-full bg-white/20 mt-1" />
              <div className="h-1.5 w-4/5 rounded-full bg-white/20" />
              <div className="h-1.5 w-3/4 rounded-full bg-white/20" />
            </div>
            <div className="flex-1 p-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="h-2.5 w-24 rounded-full bg-white/75" />
                  <div className="h-1.5 w-16 rounded-full bg-white/35" />
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/30 text-white/85 border border-white/15">
                  Preview
                </span>
              </div>
              <div
                className="h-7 rounded-lg border border-white/15 px-2.5 flex items-center justify-between"
                style={{ background: 'var(--glass-player-bg)' }}
              >
                <div className="h-1.5 w-16 rounded-full bg-white/45" />
                <div className="w-3.5 h-3.5 rounded-full bg-white/90" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {MODE_OPTIONS.map((opt) => {
          const isActive = settings.mode === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => updateSettings({ mode: opt.id })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-[#7ee8a8]/18 border-[#7ee8a8]/70 text-white shadow-sm'
                  : 'bg-white/6 border-white/10 text-white/65 hover:text-white hover:bg-white/12'
              }`}
            >
              <span className={isActive ? 'text-[#7ee8a8]' : 'text-white/55'}>{opt.icon}</span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mode-Specific Controls */}
      {settings.mode === 'preset' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WALLPAPER_PRESETS.map((preset) => {
            const isSelected = settings.presetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => updateSettings({ mode: 'preset', presetId: preset.id })}
                className={`group relative h-24 rounded-xl overflow-hidden border text-left transition-all ${
                  isSelected
                    ? 'border-[#7ee8a8] ring-2 ring-[#7ee8a8]/30'
                    : 'border-white/15 hover:border-white/35'
                }`}
              >
                <img
                  src={preset.src}
                  alt={preset.label}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="relative z-10 h-full p-3 flex items-end justify-between">
                  <div>
                    <p className="text-xs font-bold text-white leading-tight">{preset.label}</p>
                    <p className="text-[10px] text-white/70">{preset.subtitle}</p>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#7ee8a8] text-[#092014] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {settings.mode === 'gradient' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {GRADIENT_PRESETS.map((grad) => {
            const isSelected = settings.gradientId === grad.id;
            return (
              <button
                key={grad.id}
                onClick={() => updateSettings({ mode: 'gradient', gradientId: grad.id })}
                className={`relative h-20 rounded-xl overflow-hidden border text-left transition-all ${
                  isSelected
                    ? 'border-[#7ee8a8] ring-2 ring-[#7ee8a8]/30'
                    : 'border-white/15 hover:border-white/35'
                }`}
                style={{ background: grad.preview }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <div className="relative z-10 h-full p-2.5 flex items-end justify-between">
                  <span className="text-xs font-semibold text-white drop-shadow">{grad.label}</span>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#7ee8a8] text-[#092014] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {settings.mode === 'artwork' && (
        <div className="rounded-xl bg-black/25 border border-white/12 p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/10 overflow-hidden shrink-0 flex items-center justify-center">
            {currentSong?.album?.artwork ? (
              <img
                src={currentSong.album.artwork}
                alt={currentSong.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Disc3 className="w-5 h-5 text-[#7ee8a8]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white">
              Background Dinamis dari Sampul Lagu
            </p>
            <p className="text-[11px] text-white/60 mt-0.5 leading-relaxed">
              {currentSong
                ? `Saat ini mengikuti "${currentSong.title}". Blur otomatis minimal 18px agar tetap nyaman dibaca.`
                : 'Putar lagu apa saja untuk menyesuaikan warna background secara otomatis. Saat belum ada lagu, wallpaper default ditampilkan.'}
            </p>
          </div>
        </div>
      )}

      {settings.mode === 'custom' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#14252e] hover:bg-white/90 text-xs font-bold transition disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              {isUploading ? 'Memproses...' : 'Unggah Foto dari Perangkat'}
            </button>

            {settings.customImageUrl && (
              <button
                onClick={() => {
                  clearCustomImage();
                  onShowToast('Gambar Dihapus', 'Kembali ke wallpaper default.', 'info');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-rose-500/15 border border-white/15 hover:border-rose-400/40 text-xs font-semibold text-white/75 hover:text-rose-300 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            )}
          </div>

          {settings.customImageName && settings.customImageUrl && (
            <p className="text-[11px] text-[#7ee8a8] truncate">
              Aktif: {settings.customImageName}
            </p>
          )}

          <form onSubmit={handleApplyUrl} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Link2 className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Atau tempel URL gambar (https://...)"
                className="w-full rounded-xl bg-black/25 border border-white/15 pl-8 pr-3 py-2 text-xs text-white placeholder-white/45 focus:outline-none focus:border-[#7ee8a8]/60 transition"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition shrink-0"
            >
              Terapkan URL
            </button>
          </form>
        </div>
      )}

      {/* Sliders: Blur, Brightness, Dim */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-white/12">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-white/80">
              <Droplets className="w-3.5 h-3.5 text-[#7ee8a8]" />
              Blur
            </span>
            <span className="font-mono text-[11px] tabular-nums text-white/60">
              {settings.blur}px
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={40}
            step={1}
            value={settings.blur}
            onChange={(e) => updateSettings({ blur: Number(e.target.value) })}
            className="music-slider w-full"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-white/80">
              <Sun className="w-3.5 h-3.5 text-[#7ee8a8]" />
              Kecerahan
            </span>
            <span className="font-mono text-[11px] tabular-nums text-white/60">
              {settings.brightness}%
            </span>
          </div>
          <input
            type="range"
            min={40}
            max={130}
            step={5}
            value={settings.brightness}
            onChange={(e) => updateSettings({ brightness: Number(e.target.value) })}
            className="music-slider w-full"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-white/80">
              <Moon className="w-3.5 h-3.5 text-[#7ee8a8]" />
              Overlay Gelap
            </span>
            <span className="font-mono text-[11px] tabular-nums text-white/60">
              {settings.dim}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            step={5}
            value={settings.dim}
            onChange={(e) => updateSettings({ dim: Number(e.target.value) })}
            className="music-slider w-full"
          />
        </div>
      </div>

      {/* Glass Panel Tint Selector */}
      <div className="space-y-2.5 pt-3 border-t border-white/12">
        <p className="text-xs font-semibold text-white/80">Gaya Kaca Panel</p>
        <div className="grid grid-cols-3 gap-2">
          {GLASS_OPTIONS.map((opt) => {
            const isActive = settings.glassStyle === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => updateSettings({ glassStyle: opt.id })}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'bg-[#7ee8a8]/15 border-[#7ee8a8]/70 text-white'
                    : 'bg-white/5 border-white/10 text-white/65 hover:text-white hover:bg-white/10'
                }`}
              >
                <p className="text-xs font-bold leading-tight">{opt.label}</p>
                <p className="text-[10px] text-white/50 mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
