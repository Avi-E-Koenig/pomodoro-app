import { useEffect, useReducer, useState } from 'react';
import { MODES, type Mode, type Settings } from '@/lib/settings';
import { initialTimer, timerReducer } from '@/lib/timer';

// A few ticks per second keeps the seconds display on time; the reducer
// reads Date.now(), so a slow or throttled tick never makes the timer drift.
const TICK_MS = 250;

/**
 * The timer state machine wired to the clock and to the timer lengths.
 * The component only renders the state and calls toggle / selectMode.
 */
export function useTimer(minutes: Settings['minutes']) {
  const [timer, dispatch] = useReducer(timerReducer, undefined, () =>
    initialTimer('pomodoro', minutes),
  );

  // New lengths (loaded, applied, or changed in another tab) reset the timer;
  // a colour or font change passes the same object and keeps it running.
  // Adjusted during render rather than in an effect, so no frame shows the
  // old length (React's "adjusting state when a prop changes" pattern).
  const [lengths, setLengths] = useState(minutes);
  if (lengths !== minutes) {
    setLengths(minutes);
    if (MODES.some((m) => lengths[m] !== minutes[m])) {
      dispatch({ type: 'apply-settings', minutes });
    }
  }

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

  function toggle() {
    const now = Date.now();
    dispatch(running ? { type: 'pause', now } : { type: 'start', now });
  }

  function selectMode(mode: Mode) {
    dispatch({ type: 'select-mode', mode, minutes });
  }

  return { timer, toggle, selectMode };
}
