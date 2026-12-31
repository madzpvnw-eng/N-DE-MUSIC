import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import appleBackdrop from '../assets/images/apple_glass_backdrop_1798641927760.jpg';
import heroStudio from '../assets/images/hero_music_studio_1798641929572.jpg';

export type BackgroundMode = 'preset' | 'gradient' | 'artwork' | 'custom';
export type GlassStyle = 'light' | 'balanced' | 'deep';

export interface WallpaperPreset {
  id: string;
  label: string;
  subtitle: string;
  src: string;
}

export interface GradientPreset {
  id: string;
  label: string;
  css: string;
  preview: string;
  baseColor: string;
}

export interface BackgroundSettings {
  mode: BackgroundMode;
  presetId: string;
  gradientId: string;
  customImageUrl: string | null;
  customImageName: string | null;
  blur: number; // 0 - 40 px
  brightness: number; // 40 - 130 %
  dim: number; // 0 - 80 %
  glassStyle: GlassStyle;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'alpine-glass',
    label: 'Alpine Glass',
    subtitle: 'Default scenic',
    src: appleBackdrop,
  },
  {
    id: 'studio-mood',
    label: 'Midnight Studio',
    subtitle: 'Dark warm studio',
    src: heroStudio,
  },
];

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'ocean-mist',
    label: 'Ocean Mist',
    css: 'radial-gradient(circle at 18% 20%, #4b7d8e 0%, transparent 52%), radial-gradient(circle at 82% 18%, #2a5f6f 0%, transparent 48%), radial-gradient(circle at 55% 88%, #347068 0%, transparent 55%), linear-gradient(145deg, #162933 0%, #0f1d24 100%)',
    preview: 'linear-gradient(135deg, #4b7d8e 0%, #2a5f6f 50%, #162933 100%)',
    baseColor: '#162933',
  },
  {
    id: 'emerald-aurora',
    label: 'Emerald Aurora',
    css: 'radial-gradient(circle at 22% 24%, #2d8a68 0%, transparent 48%), radial-gradient(circle at 80% 72%, #1d5a6c 0%, transparent 52%), radial-gradient(circle at 50% 10%, #4ec493 0%, transparent 42%), linear-gradient(160deg, #0d211d 0%, #081518 100%)',
    preview: 'linear-gradient(135deg, #4ec493 0%, #2d8a68 45%, #0d211d 100%)',
    baseColor: '#0d211d',
  },
  {
    id: 'midnight-indigo',
    label: 'Midnight Indigo',
    css: 'radial-gradient(circle at 15% 15%, #3d4f9f 0%, transparent 50%), radial-gradient(circle at 86% 26%, #593b8a 0%, transparent 48%), radial-gradient(circle at 48% 85%, #1e4268 0%, transparent 52%), linear-gradient(155deg, #11162c 0%, #090b16 100%)',
    preview: 'linear-gradient(135deg, #3d4f9f 0%, #593b8a 50%, #11162c 100%)',
    baseColor: '#11162c',
  },
  {
    id: 'sunset-dusk',
    label: 'Sunset Dusk',
    css: 'radial-gradient(circle at 20% 25%, #b85d6f 0%, transparent 48%), radial-gradient(circle at 82% 20%, #a96b4d 0%, transparent 50%), radial-gradient(circle at 55% 86%, #453564 0%, transparent 55%), linear-gradient(155deg, #271b2e 0%, #14101c 100%)',
    preview: 'linear-gradient(135deg, #b85d6f 0%, #a96b4d 45%, #271b2e 100%)',
    baseColor: '#271b2e',
  },
  {
    id: 'arctic-slate',
    label: 'Arctic Slate',
    css: 'radial-gradient(circle at 25% 18%, #6c8192 0%, transparent 48%), radial-gradient(circle at 80% 78%, #3c4d5b 0%, transparent 52%), linear-gradient(145deg, #26323b 0%, #12191f 100%)',
    preview: 'linear-gradient(135deg, #6c8192 0%, #3c4d5b 50%, #12191f 100%)',
    baseColor: '#1a232a',
  },
  {
    id: 'deep-obsidian',
    label: 'Deep Obsidian',
    css: 'radial-gradient(circle at 50% 0%, #2a3338 0%, transparent 55%), radial-gradient(circle at 85% 90%, #1b2824 0%, transparent 50%), linear-gradient(180deg, #101316 0%, #060708 100%)',
    preview: 'linear-gradient(135deg, #2a3338 0%, #101316 55%, #060708 100%)',
    baseColor: '#0b0d0f',
  },
];

export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
  mode: 'preset',
  presetId: 'alpine-glass',
  gradientId: 'ocean-mist',
  customImageUrl: null,
  customImageName: null,
  blur: 0,
  brightness: 100,
  dim: 20,
  glassStyle: 'balanced',
};

const STORAGE_KEY = 'node_music_background_settings_v1';

const GLASS_STYLE_TOKENS: Record<
  GlassStyle,
  { windowBg: string; sidebarBg: string; playerBg: string; border: string }
> = {
  light: {
    windowBg:
      'linear-gradient(135deg, rgba(208, 224, 232, 0.28) 0%, rgba(112, 146, 158, 0.24) 52%, rgba(62, 92, 108, 0.30) 100%)',
    sidebarBg: 'rgba(235, 244, 248, 0.16)',
    playerBg: 'rgba(24, 42, 52, 0.44)',
    border: 'rgba(255, 255, 255, 0.30)',
  },
  balanced: {
    windowBg:
      'linear-gradient(135deg, rgba(164, 192, 200, 0.36) 0%, rgba(74, 108, 120, 0.36) 52%, rgba(44, 72, 86, 0.44) 100%)',
    sidebarBg: 'rgba(215, 232, 238, 0.16)',
    playerBg: 'rgba(18, 34, 42, 0.54)',
    border: 'rgba(255, 255, 255, 0.22)',
  },
  deep: {
    windowBg:
      'linear-gradient(135deg, rgba(28, 42, 50, 0.62) 0%, rgba(16, 26, 34, 0.68) 52%, rgba(10, 16, 22, 0.78) 100%)',
    sidebarBg: 'rgba(12, 20, 26, 0.42)',
    playerBg: 'rgba(10, 18, 24, 0.74)',
    border: 'rgba(255, 255, 255, 0.16)',
  },
};

export function sanitizeBackgroundImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export async function compressImageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran gambar maksimal 15 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gambar tidak valid atau rusak.'));
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function clamp(num: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback;
}

function loadSettings(): BackgroundSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BACKGROUND_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<BackgroundSettings>;

    const validMode: BackgroundMode =
      parsed.mode === 'preset' ||
      parsed.mode === 'gradient' ||
      parsed.mode === 'artwork' ||
      parsed.mode === 'custom'
        ? parsed.mode
        : 'preset';

    const validGlass: GlassStyle =
      parsed.glassStyle === 'light' ||
      parsed.glassStyle === 'balanced' ||
      parsed.glassStyle === 'deep'
        ? parsed.glassStyle
        : 'balanced';

    const presetId = WALLPAPER_PRESETS.some((p) => p.id === parsed.presetId)
      ? String(parsed.presetId)
      : DEFAULT_BACKGROUND_SETTINGS.presetId;

    const gradientId = GRADIENT_PRESETS.some((g) => g.id === parsed.gradientId)
      ? String(parsed.gradientId)
      : DEFAULT_BACKGROUND_SETTINGS.gradientId;

    const safeCustomUrl =
      typeof parsed.customImageUrl === 'string'
        ? sanitizeBackgroundImageUrl(parsed.customImageUrl)
        : null;

    return {
      mode: validMode === 'custom' && !safeCustomUrl ? 'preset' : validMode,
      presetId,
      gradientId,
      customImageUrl: safeCustomUrl,
      customImageName:
        typeof parsed.customImageName === 'string' ? parsed.customImageName.slice(0, 80) : null,
      blur: clamp(Number(parsed.blur), 0, 40, DEFAULT_BACKGROUND_SETTINGS.blur),
      brightness: clamp(Number(parsed.brightness), 40, 130, DEFAULT_BACKGROUND_SETTINGS.brightness),
      dim: clamp(Number(parsed.dim), 0, 80, DEFAULT_BACKGROUND_SETTINGS.dim),
      glassStyle: validGlass,
    };
  } catch {
    return DEFAULT_BACKGROUND_SETTINGS;
  }
}

interface AppearanceContextValue {
  settings: BackgroundSettings;
  updateSettings: (patch: Partial<BackgroundSettings>) => boolean;
  resetSettings: () => void;
  setCustomImage: (url: string, label?: string) => { success: boolean; error?: string };
  clearCustomImage: () => void;
  activePreset: WallpaperPreset;
  activeGradient: GradientPreset;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<BackgroundSettings>(() => loadSettings());

  // Apply dynamic glass frosting tokens to root CSS variables
  useEffect(() => {
    const tokens = GLASS_STYLE_TOKENS[settings.glassStyle];
    const root = document.documentElement;
    root.style.setProperty('--glass-window-bg', tokens.windowBg);
    root.style.setProperty('--glass-sidebar-bg', tokens.sidebarBg);
    root.style.setProperty('--glass-player-bg', tokens.playerBg);
    root.style.setProperty('--glass-border', tokens.border);
  }, [settings.glassStyle]);

  const persist = useCallback((next: BackgroundSettings): boolean => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<BackgroundSettings>): boolean => {
      let saved = true;
      setSettings((prev) => {
        const next: BackgroundSettings = {
          ...prev,
          ...patch,
          blur:
            patch.blur !== undefined
              ? clamp(patch.blur, 0, 40, prev.blur)
              : prev.blur,
          brightness:
            patch.brightness !== undefined
              ? clamp(patch.brightness, 40, 130, prev.brightness)
              : prev.brightness,
          dim:
            patch.dim !== undefined
              ? clamp(patch.dim, 0, 80, prev.dim)
              : prev.dim,
        };
        saved = persist(next);
        return next;
      });
      return saved;
    },
    [persist]
  );

  const setCustomImage = useCallback(
    (rawUrl: string, label?: string): { success: boolean; error?: string } => {
      const safeUrl = sanitizeBackgroundImageUrl(rawUrl);
      if (!safeUrl) {
        return {
          success: false,
          error: 'URL gambar tidak valid. Gunakan link https:// atau unggah file gambar.',
        };
      }

      const next: BackgroundSettings = {
        ...settings,
        mode: 'custom',
        customImageUrl: safeUrl,
        customImageName: label ? label.slice(0, 80) : 'Custom Wallpaper',
      };

      const saved = persist(next);
      if (!saved) {
        return {
          success: false,
          error: 'Ukuran gambar terlalu besar untuk disimpan di browser. Coba gambar yang lebih kecil.',
        };
      }

      setSettings(next);
      return { success: true };
    },
    [persist, settings]
  );

  const clearCustomImage = useCallback(() => {
    setSettings((prev) => {
      const next: BackgroundSettings = {
        ...prev,
        mode: prev.mode === 'custom' ? 'preset' : prev.mode,
        customImageUrl: null,
        customImageName: null,
      };
      persist(next);
      return next;
    });
  }, [persist]);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_BACKGROUND_SETTINGS);
    persist(DEFAULT_BACKGROUND_SETTINGS);
  }, [persist]);

  const activePreset =
    WALLPAPER_PRESETS.find((p) => p.id === settings.presetId) || WALLPAPER_PRESETS[0];
  const activeGradient =
    GRADIENT_PRESETS.find((g) => g.id === settings.gradientId) || GRADIENT_PRESETS[0];

  return (
    <AppearanceContext.Provider
      value={{
        settings,
        updateSettings,
        resetSettings,
        setCustomImage,
        clearCustomImage,
        activePreset,
        activeGradient,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
};

export const useAppearance = (): AppearanceContextValue => {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    throw new Error('useAppearance must be used within an AppearanceProvider');
  }
  return ctx;
};
