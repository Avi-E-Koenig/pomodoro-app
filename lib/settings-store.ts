// localStorage-backed settings for useSyncExternalStore: the server render
// (static export) uses the defaults, the browser reads the saved settings.
// Also follows changes made in another tab.
import { DEFAULT_SETTINGS, STORAGE_KEY, parseSettings, type Settings } from './settings';

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Settings = DEFAULT_SETTINGS;

function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY) listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

/** Same object until the stored text changes, as useSyncExternalStore requires. */
export function getSnapshot(): Settings {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseSettings(raw);
  }
  return cached;
}

export function getServerSnapshot(): Settings {
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  listeners.forEach((l) => l());
}
