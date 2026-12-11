import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, clampMinutes, parseSettings } from './settings';

describe('parseSettings', () => {
  it('falls back to the defaults for nothing or broken JSON', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{not json')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('42')).toEqual(DEFAULT_SETTINGS);
  });

  it('merges a partial save with the defaults', () => {
    const s = parseSettings(JSON.stringify({ color: 'cyan', minutes: { pomodoro: 40 } }));
    expect(s).toEqual({
      ...DEFAULT_SETTINGS,
      color: 'cyan',
      minutes: { ...DEFAULT_SETTINGS.minutes, pomodoro: 40 },
    });
  });

  it('drops unknown fonts and colours and clamps minutes', () => {
    const s = parseSettings(
      JSON.stringify({ font: 'comic', color: 'green', minutes: { 'short-break': 500 } }),
    );
    expect(s.font).toBe('sans');
    expect(s.color).toBe('red');
    expect(s.minutes['short-break']).toBe(99);
  });
});

describe('clampMinutes', () => {
  it('keeps whole minutes between 1 and 99', () => {
    expect(clampMinutes(0)).toBe(1);
    expect(clampMinutes(12.6)).toBe(13);
    expect(clampMinutes(Number.NaN)).toBe(1);
  });
});
