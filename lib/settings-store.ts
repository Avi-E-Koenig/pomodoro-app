// localStorage-backed settings for useSyncExternalStore: the server render
// (static export) uses the defaults, the browser reads the saved settings.
// Also follows changes made in another tab.
import { DEFAULT_SETTINGS, STORAGE_KEY, parseSettings, type Settings } from './settings';

const listeners = new Set<() => void>();

// localStorage can throw (blocked storage, some privacy modes, a full quota).
// Once it fails, settings live in memory for the rest of the visit.
let memoryOnly = false;
let memoryRaw: string | null = null;

function readRaw(): string | null {
  if (memoryOnly) return memoryRaw;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    memoryOnly = true;
    return memoryRaw;
  }
}

function writeRaw(raw: string): void {
  memoryRaw = raw;
  if (memoryOnly) return;
  try {
    localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    memoryOnly = true;
  }
}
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
  const raw = readRaw();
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
  writeRaw(JSON.stringify(settings));
  listeners.forEach((l) => l());
}
