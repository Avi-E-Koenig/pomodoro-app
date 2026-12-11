import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './settings';
import { formatTime, fractionLeft, initialTimer, secondsLeft, timerReducer } from './timer';

const minutes = DEFAULT_SETTINGS.minutes;
const fresh = () => initialTimer('pomodoro', minutes);

describe('timerReducer', () => {
  it('starts idle at the full length of the mode', () => {
    expect(fresh()).toMatchObject({ status: 'idle', remainingMs: 25 * 60_000, endsAt: null });
  });

  it('counts down from timestamps, not from the number of ticks', () => {
    const running = timerReducer(fresh(), { type: 'start', now: 0 });
    // One tick after 10 minutes in a throttled background tab still shows the right time
    const later = timerReducer(running, { type: 'tick', now: 10 * 60_000 });
    expect(later.remainingMs).toBe(15 * 60_000);
  });

  it('keeps the remaining time while paused and resumes from it', () => {
    let s = timerReducer(fresh(), { type: 'start', now: 0 });
    s = timerReducer(s, { type: 'pause', now: 60_000 });
    expect(s).toMatchObject({ status: 'paused', remainingMs: 24 * 60_000, endsAt: null });
    // Time passing while paused changes nothing
    s = timerReducer(s, { type: 'tick', now: 5 * 60_000 });
    expect(s.remainingMs).toBe(24 * 60_000);
    s = timerReducer(s, { type: 'start', now: 5 * 60_000 });
    expect(s.endsAt).toBe(29 * 60_000);
  });

  it('finishes at zero and restarts from the full length', () => {
    let s = timerReducer(fresh(), { type: 'start', now: 0 });
    s = timerReducer(s, { type: 'tick', now: 26 * 60_000 });
    expect(s).toMatchObject({ status: 'finished', remainingMs: 0 });
    s = timerReducer(s, { type: 'start', now: 30 * 60_000 });
    expect(s).toMatchObject({ status: 'running', remainingMs: 25 * 60_000, endsAt: 55 * 60_000 });
  });

  it('switching mode resets to that mode, stopped', () => {
    const running = timerReducer(fresh(), { type: 'start', now: 0 });
    const s = timerReducer(running, { type: 'select-mode', mode: 'short-break', minutes });
    expect(s).toMatchObject({ mode: 'short-break', status: 'idle', remainingMs: 5 * 60_000 });
  });

  it('applying settings resets the current mode to its new length', () => {
    const running = timerReducer(fresh(), { type: 'start', now: 0 });
    const s = timerReducer(running, {
      type: 'apply-settings',
      minutes: { ...minutes, pomodoro: 50 },
    });
    expect(s).toMatchObject({ mode: 'pomodoro', status: 'idle', remainingMs: 50 * 60_000 });
  });
});

describe('display helpers', () => {
  it('rounds seconds up so a fresh timer shows its full length', () => {
    const s = timerReducer(timerReducer(fresh(), { type: 'start', now: 0 }), {
      type: 'tick',
      now: 400,
    });
    expect(formatTime(secondsLeft(s))).toBe('25:00');
  });

  it('pads minutes and seconds', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(17 * 60 + 59)).toBe('17:59');
    expect(formatTime(99 * 60)).toBe('99:00');
  });

  it('reports the share of time left', () => {
    const s = timerReducer(timerReducer(fresh(), { type: 'start', now: 0 }), {
      type: 'tick',
      now: 5 * 60_000,
    });
    expect(fractionLeft(s)).toBe(0.8);
  });
});
