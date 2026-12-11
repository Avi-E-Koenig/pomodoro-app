'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Mode, Settings } from '@/lib/settings';
import { getServerSnapshot, getSnapshot, saveSettings, subscribe } from '@/lib/settings-store';
import { applyTheme } from '@/lib/theme';
import { formatTime, secondsLeft } from '@/lib/timer';
import { useTimer } from '@/hooks/useTimer';
import { MODE_LABELS, ModeTabs } from './mode-tabs';
import { SettingsIcon } from './icons';
import { SettingsDialog } from './settings-dialog';
import { TimerDial } from './timer-dial';

export function PomodoroApp() {
  // Prerendered with the defaults; the saved settings take over after hydration
  const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Bumped on every open so the dialog starts from the applied settings
  const [dialogKey, setDialogKey] = useState(0);
  const { timer, toggle, selectMode } = useTimer(settings.minutes);
  // Idle says nothing on page load, but after a mode change it names the new
  // mode and its length, so screen reader users know what Start will run.
  const [modeChosen, setModeChosen] = useState(false);

  useEffect(() => applyTheme(settings), [settings]);

  // Remaining time in the tab title, so it can be seen from other tabs
  const time = formatTime(secondsLeft(timer));
  useEffect(() => {
    document.title =
      timer.status === 'idle'
        ? 'Frontend Mentor | Pomodoro app'
        : `${time} · ${MODE_LABELS[timer.mode]}`;
  }, [time, timer.status, timer.mode]);

  // Announced once per change (mode, start, pause, finish): the ticking time itself
  // is a role="timer", which screen readers don't read out every second.
  const label = MODE_LABELS[timer.mode];
  const announcement = {
    idle: modeChosen ? `${label}, ${minutesText(settings.minutes[timer.mode])}` : '',
    running: `${label} timer running`,
    paused: `${label} timer paused at ${time}`,
    finished: `${label} time is up`,
  }[timer.status];

  function chooseMode(mode: Mode) {
    selectMode(mode);
    setModeChosen(true);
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
      <ModeTabs mode={timer.mode} onSelect={chooseMode} />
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

function minutesText(minutes: number): string {
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}
