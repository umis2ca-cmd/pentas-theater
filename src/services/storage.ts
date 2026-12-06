import { DEFAULT_SETTINGS, INITIAL_SAMPLE_WORKS } from '../data/sampleData';
import type { AppSettings, PentasBackupData, Work } from '../types/theater';

const WORKS_KEY = 'pentas_theater_works_v1';
const SETTINGS_KEY = 'pentas_theater_settings_v1';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Clean storage adapter designed so localStorage can be swapped for Supabase later
 * without changing UI components.
 */
export const theaterStorage = {
  loadWorks(): Work[] {
    try {
      const raw = localStorage.getItem(WORKS_KEY);
      if (!raw) {
        localStorage.setItem(WORKS_KEY, JSON.stringify(INITIAL_SAMPLE_WORKS));
        return INITIAL_SAMPLE_WORKS;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed as Work[];
      }
      return INITIAL_SAMPLE_WORKS;
    } catch {
      return INITIAL_SAMPLE_WORKS;
    }
  },

  saveWorks(works: Work[]): void {
    try {
      localStorage.setItem(WORKS_KEY, JSON.stringify(works));
    } catch (err) {
      console.error('Failed to save works to localStorage:', err);
    }
  },

  loadSettings(): AppSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) {
        return DEFAULT_SETTINGS;
      }
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        theme: parsed.theme ?? DEFAULT_SETTINGS.theme,
        tmdbApiKey: parsed.tmdbApiKey ?? '',
        geminiApiKey: parsed.geminiApiKey ?? '',
        services:
          Array.isArray(parsed.services) && parsed.services.length > 0
            ? parsed.services
            : DEFAULT_SETTINGS.services,
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (err) {
      console.error('Failed to save settings to localStorage:', err);
    }
  },

  createBackup(works: Work[], settings: AppSettings): PentasBackupData {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      works,
    };
  },

  parseBackup(jsonText: string): PentasBackupData {
    const data = JSON.parse(jsonText) as Partial<PentasBackupData>;
    if (!data || !Array.isArray(data.works) || !data.settings) {
      throw new Error('バックアップJSONの形式が正しくありません。');
    }
    return {
      version: data.version ?? 1,
      exportedAt: data.exportedAt ?? new Date().toISOString(),
      settings: {
        theme: data.settings.theme ?? DEFAULT_SETTINGS.theme,
        tmdbApiKey: data.settings.tmdbApiKey ?? '',
        geminiApiKey: data.settings.geminiApiKey ?? '',
        services:
          Array.isArray(data.settings.services) && data.settings.services.length > 0
            ? data.settings.services
            : DEFAULT_SETTINGS.services,
      },
      works: data.works,
    };
  },
};

/**
 * Resize and convert an uploaded image File into a compact Data URL
 * so local uploads work smoothly in localStorage and html-to-image export.
 */
export async function fileToCompressedDataUrl(file: File, maxDimension = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像のデコードに失敗しました。'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
