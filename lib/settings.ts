// User preferences: timer lengths, font and accent colour. Stored in
// localStorage and always merged with the defaults on read, so a missing or
// broken value never breaks the app.

export const MODES = ['pomodoro', 'short-break', 'long-break'] as const;
export type Mode = (typeof MODES)[number];

export const FONTS = ['sans', 'serif', 'mono'] as const;
export type Font = (typeof FONTS)[number];

export const COLORS = ['red', 'cyan', 'purple'] as const;
export type Color = (typeof COLORS)[number];

export type Settings = {
  minutes: Record<Mode, number>;
  font: Font;
  color: Color;
};

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 99;

export const DEFAULT_SETTINGS: Settings = {
  minutes: { pomodoro: 25, 'short-break': 5, 'long-break': 15 },
  font: 'sans',
  color: 'red',
};

export const STORAGE_KEY = 'pomodoro-settings';

export function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return MIN_MINUTES;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(value)));
}

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

/** Turns whatever was stored (or nothing) into valid settings. */
export function parseSettings(raw: string | null): Settings {
  let data: unknown;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }
  if (typeof data !== 'object' || data === null) return DEFAULT_SETTINGS;

  const stored = data as Partial<Record<keyof Settings, unknown>>;
  const storedMinutes = (
    typeof stored.minutes === 'object' && stored.minutes !== null ? stored.minutes : {}
  ) as Partial<Record<Mode, unknown>>;

  const minutes = { ...DEFAULT_SETTINGS.minutes };
  for (const mode of MODES) {
    const value = storedMinutes[mode];
    if (typeof value === 'number') minutes[mode] = clampMinutes(value);
  }

  return {
    minutes,
    font: isOneOf(FONTS, stored.font) ? stored.font : DEFAULT_SETTINGS.font,
    color: isOneOf(COLORS, stored.color) ? stored.color : DEFAULT_SETTINGS.color,
  };
}
