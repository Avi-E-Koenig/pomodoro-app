'use client';

import { useEffect, useReducer } from 'react';
import { DEFAULT_SETTINGS, type Mode } from '@/lib/settings';
import { formatTime, initialTimer, secondsLeft, timerReducer } from '@/lib/timer';
import { MODE_LABELS, ModeTabs } from './mode-tabs';
import { TimerDial } from './timer-dial';

// A few ticks per second keeps the seconds display on time; the reducer
// reads Date.now(), so a slow or throttled tick never makes the timer drift.
const TICK_MS = 250;

export function PomodoroApp() {
  const settings = DEFAULT_SETTINGS;
  const [timer, dispatch] = useReducer(timerReducer, undefined, () =>
    initialTimer('pomodoro', settings.minutes),
  );

  const running = timer.status === 'running';
  useEffect(() => {
    if (!running) return;
    const tick = () => dispatch({ type: 'tick', now: Date.now() });
    const id = setInterval(tick, TICK_MS);
    // Catch up at once when the tab comes back to the foreground
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running]);

  // Remaining time in the tab title, so it can be seen from other tabs
  const time = formatTime(secondsLeft(timer));
  useEffect(() => {
    document.title =
      timer.status === 'idle'
        ? 'Frontend Mentor | Pomodoro app'
        : `${time} · ${MODE_LABELS[timer.mode]}`;
  }, [time, timer.status, timer.mode]);

  function toggle() {
    const now = Date.now();
    dispatch(running ? { type: 'pause', now } : { type: 'start', now });
  }

  function selectMode(mode: Mode) {
    dispatch({ type: 'select-mode', mode, minutes: settings.minutes });
  }

  return (
    <main className="pomodoro">
      <h1 className="pomodoro__title">pomodoro</h1>
      <ModeTabs mode={timer.mode} onSelect={selectMode} />
      <TimerDial timer={timer} onToggle={toggle} />
    </main>
  );
}
