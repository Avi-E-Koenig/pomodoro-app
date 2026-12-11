import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, STORAGE_KEY, type Settings } from './settings';

// The store keeps module state, so each test loads a fresh copy
const loadStore = () => import('./settings-store');
const cyan: Settings = { ...DEFAULT_SETTINGS, color: 'cyan' };

function fakeStorage(overrides: Partial<Storage> = {}): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
    ...overrides,
  };
}

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

describe('settings store', () => {
  it('saves to and reads from localStorage', async () => {
    const storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);
    const store = await loadStore();
    store.saveSettings(cyan);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).color).toBe('cyan');
    expect(store.getSnapshot()).toEqual(cyan);
  });

  it('falls back to the defaults, then memory, when storage is blocked', async () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    vi.stubGlobal('localStorage', fakeStorage({ getItem: blocked, setItem: blocked }));
    const store = await loadStore();
    expect(store.getSnapshot()).toEqual(DEFAULT_SETTINGS);
    expect(() => store.saveSettings(cyan)).not.toThrow();
    expect(store.getSnapshot()).toEqual(cyan);
  });

  it('keeps the applied settings when the quota is full', async () => {
    const storage = fakeStorage({
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
    });
    vi.stubGlobal('localStorage', storage);
    const store = await loadStore();
    store.saveSettings(cyan);
    expect(store.getSnapshot()).toEqual(cyan);
  });

  it('returns the same object until the stored text changes', async () => {
    const storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);
    const store = await loadStore();
    const first = store.getSnapshot();
    expect(store.getSnapshot()).toBe(first);

    // Another tab writes new settings: a new object with the new values
    storage.setItem(STORAGE_KEY, JSON.stringify(cyan));
    const second = store.getSnapshot();
    expect(second).not.toBe(first);
    expect(second).toEqual(cyan);
    expect(store.getSnapshot()).toBe(second);
  });

  it('notifies subscribers when settings are saved, until they unsubscribe', async () => {
    vi.stubGlobal('localStorage', fakeStorage());
    vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() });
    const store = await loadStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.saveSettings(cyan);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.saveSettings(DEFAULT_SETTINGS);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
