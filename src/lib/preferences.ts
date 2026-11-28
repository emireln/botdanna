// The device's own choices for sounds. They live in this app's local storage, so each device keeps its own: a sound
// switched on a laptop does not switch on a phone.
import { TAB_LAYOUTS, type TabLayout } from './types';

export const SOUND_IDS = ['correct', 'wrong', 'coach'] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export interface SoundPrefs {
  /** The master switch: when it is off, no sound plays. */
  enabled: boolean;
  /** From 0 to 100. */
  volume: number;
  items: Record<SoundId, boolean>;
}

const SOUND_KEY = 'botdanna.sounds';

const DEFAULT_SOUNDS: SoundPrefs = {
  enabled: true,
  volume: 60,
  items: { correct: true, wrong: true, coach: true },
};

function readJson<T>(key: string): Partial<T> | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' ? (value as Partial<T>) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked. The choice then lasts until the app closes.
  }
}

export function readSoundPrefs(): SoundPrefs {
  const saved = readJson<SoundPrefs>(SOUND_KEY);
  const volume = typeof saved?.volume === 'number' && Number.isFinite(saved.volume) ? saved.volume : DEFAULT_SOUNDS.volume;
  return {
    enabled: typeof saved?.enabled === 'boolean' ? saved.enabled : DEFAULT_SOUNDS.enabled,
    volume: Math.min(100, Math.max(0, Math.round(volume))),
    items: { ...DEFAULT_SOUNDS.items, ...(saved?.items ?? {}) },
  };
}

export function writeSoundPrefs(prefs: SoundPrefs): void {
  writeJson(SOUND_KEY, prefs);
}

// The tab layout is saved on the profile now (see lib/tabLayout.ts). Before that, each device kept its own choice under
// this key. The choice is read once, moved into the profile, and removed, so nothing is kept in two places.
const LEGACY_TAB_LAYOUT_KEY = 'botdanna.tabs';

/** The tab layout this device saved before the profile kept it, or null when there is none. */
export function readLegacyTabLayout(): TabLayout | null {
  try {
    const value = window.localStorage.getItem(LEGACY_TAB_LAYOUT_KEY);
    return (TAB_LAYOUTS as readonly string[]).includes(value ?? '') ? (value as TabLayout) : null;
  } catch {
    return null;
  }
}

export function clearLegacyTabLayout(): void {
  try {
    window.localStorage.removeItem(LEGACY_TAB_LAYOUT_KEY);
  } catch {
    // Storage can be blocked. The old choice is then read again next time, and moved again.
  }
}
