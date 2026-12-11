// Pure timer state machine. Time is read from timestamps (`now`) passed in by
// the caller, never counted from ticks: browsers throttle intervals in
// background tabs, so counting ticks would drift.
import type { Mode, Settings } from './settings';

export type Status = 'idle' | 'running' | 'paused' | 'finished';

export type TimerState = {
  mode: Mode;
  status: Status;
  durationMs: number;
  remainingMs: number;
  /** Timestamp the running timer reaches zero; null unless running. */
  endsAt: number | null;
};

export type TimerAction =
  | { type: 'start'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'select-mode'; mode: Mode; minutes: Settings['minutes'] }
  | { type: 'apply-settings'; minutes: Settings['minutes'] };

const MS_PER_MINUTE = 60_000;

export function initialTimer(mode: Mode, minutes: Settings['minutes']): TimerState {
  const durationMs = minutes[mode] * MS_PER_MINUTE;
  return { mode, status: 'idle', durationMs, remainingMs: durationMs, endsAt: null };
}

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case 'start': {
      if (state.status === 'running') return state;
      // Starting a finished timer runs it again from the full length
      const remainingMs = state.status === 'finished' ? state.durationMs : state.remainingMs;
      return { ...state, status: 'running', remainingMs, endsAt: action.now + remainingMs };
    }
    case 'pause': {
      if (state.status !== 'running' || state.endsAt === null) return state;
      const remainingMs = Math.max(0, state.endsAt - action.now);
      return { ...state, status: 'paused', remainingMs, endsAt: null };
    }
    case 'tick': {
      if (state.status !== 'running' || state.endsAt === null) return state;
      const remainingMs = Math.max(0, state.endsAt - action.now);
      if (remainingMs === 0) return { ...state, status: 'finished', remainingMs, endsAt: null };
      return { ...state, remainingMs };
    }
    case 'select-mode':
      return initialTimer(action.mode, action.minutes);
    case 'apply-settings':
      return initialTimer(state.mode, action.minutes);
  }
}

/** Whole seconds left, rounded up so the display shows 25:00 until a full second has passed. */
export function secondsLeft(state: TimerState): number {
  return Math.ceil(state.remainingMs / 1000);
}

/** mm:ss, minutes padded to two digits (the design shows 17:59 and 00:00). */
export function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Share of the timer still left, from 1 (just started) to 0 (finished). */
export function fractionLeft(state: TimerState): number {
  return state.durationMs === 0 ? 0 : state.remainingMs / state.durationMs;
}
