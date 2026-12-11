import { MODES, type Mode } from '@/lib/settings';

export const MODE_LABELS: Record<Mode, string> = {
  pomodoro: 'pomodoro',
  'short-break': 'short break',
  'long-break': 'long break',
};

type Props = { mode: Mode; onSelect: (mode: Mode) => void };

// Toggle buttons (aria-pressed), not radios or tabs: picking a mode is an
// action that resets the timer, so it shouldn't happen while arrowing through.
export function ModeTabs({ mode, onSelect }: Props) {
  return (
    <div className="mode-tabs" role="group" aria-label="Timer">
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          className="mode-tabs__button"
          aria-pressed={m === mode}
          onClick={() => onSelect(m)}
        >
          {MODE_LABELS[m]}
        </button>
      ))}
    </div>
  );
}
