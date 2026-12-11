import { formatTime, fractionLeft, secondsLeft, type TimerState } from '@/lib/timer';

// Ring geometry from Figma: an 11px stroke on a 339px box, centred on 164px.
// The SVG scales with the dial, so the stroke stays in proportion on mobile.
const RADIUS = 164;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ACTION_LABELS = { idle: 'start', running: 'pause', paused: 'start', finished: 'restart' };

type Props = { timer: TimerState; onToggle: () => void };

export function TimerDial({ timer, onToggle }: Props) {
  const offset = CIRCUMFERENCE * (1 - fractionLeft(timer));
  return (
    <div className="timer-dial">
      <svg className="timer-dial__ring" viewBox="0 0 339 339" aria-hidden="true">
        <circle
          cx="169.5"
          cy="169.5"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <p className="timer-dial__time" role="timer">
        {formatTime(secondsLeft(timer))}
      </p>
      <button type="button" className="timer-dial__action" onClick={onToggle}>
        {ACTION_LABELS[timer.status]}
      </button>
    </div>
  );
}
