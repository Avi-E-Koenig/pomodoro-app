'use client';

import { useEffect, useReducer, useState, useSyncExternalStore } from 'react';
import { MODES, type Mode, type Settings } from '@/lib/settings';
import { getServerSnapshot, getSnapshot, saveSettings, subscribe } from '@/lib/settings-store';
import { applyTheme } from '@/lib/theme';
import { formatTime, initialTimer, secondsLeft, timerReducer } from '@/lib/timer';
import { MODE_LABELS, ModeTabs } from './mode-tabs';
import { SettingsIcon } from './icons';
import { SettingsDialog } from './settings-dialog';
import { TimerDial } from './timer-dial';

// A few ticks per second keeps the seconds display on time; the reducer
// reads Date.now(), so a slow or throttled tick never makes the timer drift.
const TICK_MS = 250;

export function PomodoroApp() {
  // Prerendered with the defaults; the saved settings take over after hydration
  const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Bumped on every open so the dialog starts from the applied settings
  const [dialogKey, setDialogKey] = useState(0);
  const [timer, dispatch] = useReducer(timerReducer, undefined, () =>
    initialTimer('pomodoro', settings.minutes),
  );

  // New timer lengths (loaded, applied, or changed in another tab) reset the
  // timer; a colour or font change keeps it running. Adjusted during render,
  // not in an effect, so no frame shows the old length.
  const [lengths, setLengths] = useState(settings.minutes);
  if (lengths !== settings.minutes) {
    setLengths(settings.minutes);
    if (MODES.some((m) => lengths[m] !== settings.minutes[m])) {
      dispatch({ type: 'apply-settings', minutes: settings.minutes });
    }
  }

  useEffect(() => applyTheme(settings), [settings]);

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

  // Announced once per change (start, pause, finish): the ticking time itself
  // is a role="timer", which screen readers don't read out every second.
  const label = MODE_LABELS[timer.mode];
  const announcement = {
    idle: '',
    running: `${label} timer running`,
    paused: `${label} timer paused at ${time}`,
    finished: `${label} time is up`,
  }[timer.status];

  function toggle() {
    const now = Date.now();
    dispatch(running ? { type: 'pause', now } : { type: 'start', now });
  }

  function selectMode(mode: Mode) {
    dispatch({ type: 'select-mode', mode, minutes: settings.minutes });
  }

  function openSettings() {
    setDialogKey((k) => k + 1);
    setSettingsOpen(true);
  }

  function applySettings(next: Settings) {
    saveSettings(next);
    setSettingsOpen(false);
  }

  return (
    <main className="pomodoro">
      <h1 className="pomodoro__title">pomodoro</h1>
      <ModeTabs mode={timer.mode} onSelect={selectMode} />
      <TimerDial timer={timer} onToggle={toggle} />
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      <button
        type="button"
        className="pomodoro__settings"
        aria-label="Settings"
        aria-haspopup="dialog"
        onClick={openSettings}
      >
        <SettingsIcon />
      </button>
      <SettingsDialog
        key={dialogKey}
        open={settingsOpen}
        settings={settings}
        onApply={applySettings}
        onClose={() => setSettingsOpen(false)}
      />
    </main>
  );
}
