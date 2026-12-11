// @vitest-environment jsdom
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, STORAGE_KEY } from '@/lib/settings';
import { PomodoroApp } from './PomodoroApp';

// Fake timers drive both setInterval and Date.now(), which the timer reads.
// Every test starts with empty storage, so none inherits saved settings.
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => vi.useRealTimers());

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<PomodoroApp />);
  return { user };
}

const time = () => screen.getByRole('timer');
const status = () => screen.getByRole('status');
const modeButton = (name: string) => screen.getByRole('button', { name });
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('timer', () => {
  it('starts on pomodoro at the default length, silently', () => {
    setup();
    expect(time()).toHaveTextContent('25:00');
    expect(modeButton('pomodoro')).toHaveAttribute('aria-pressed', 'true');
    expect(status()).toBeEmptyDOMElement();
  });

  // Every mode, starting from a different one, so each label, length and
  // transition is checked rather than only one of them
  it.each([
    { mode: 'short break', from: 'pomodoro', length: '05:00', minutes: 5, after1s: '04:59' },
    { mode: 'long break', from: 'pomodoro', length: '15:00', minutes: 15, after1s: '14:59' },
    { mode: 'pomodoro', from: 'long break', length: '25:00', minutes: 25, after1s: '24:59' },
  ])(
    'switches from $from to $mode, announces it and runs it',
    async ({ mode, from, length, minutes, after1s }) => {
      const { user } = setup();
      if (from !== 'pomodoro') await user.click(modeButton(from));
      await user.click(modeButton(mode));

      expect(time()).toHaveTextContent(length);
      for (const other of ['pomodoro', 'short break', 'long break']) {
        expect(modeButton(other)).toHaveAttribute('aria-pressed', String(other === mode));
      }
      expect(status()).toHaveTextContent(`${mode}, ${minutes} minutes`);

      await user.click(screen.getByRole('button', { name: 'start' }));
      expect(status()).toHaveTextContent(`${mode} timer running`);
      advance(1_000);
      expect(time()).toHaveTextContent(after1s);
    },
  );

  it('counts down, pauses and resumes', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'start' }));
    expect(status()).toHaveTextContent('pomodoro timer running');
    advance(61_000);
    expect(time()).toHaveTextContent('23:59');

    await user.click(screen.getByRole('button', { name: 'pause' }));
    expect(status()).toHaveTextContent('pomodoro timer paused at 23:59');
    advance(60_000);
    expect(time()).toHaveTextContent('23:59');

    await user.click(screen.getByRole('button', { name: 'start' }));
    advance(1_000);
    expect(time()).toHaveTextContent('23:58');
  });

  it('finishes at 00:00 and restarts at the full length', async () => {
    const { user } = setup();
    await user.click(modeButton('short break'));
    await user.click(screen.getByRole('button', { name: 'start' }));
    advance(5 * 60_000);
    expect(time()).toHaveTextContent('00:00');
    expect(status()).toHaveTextContent('short break time is up');

    await user.click(screen.getByRole('button', { name: 'restart' }));
    expect(status()).toHaveTextContent('short break timer running');
    advance(1_000);
    expect(time()).toHaveTextContent('04:59');
  });
});

describe('progress ring', () => {
  // The ring is decorative (aria-hidden), so it is read from the SVG: the share
  // of the circle that is used up is stroke-dashoffset / stroke-dasharray.
  const usedUp = () => {
    const circle = document.querySelector('.timer-dial__ring circle')!;
    return (
      Number(circle.getAttribute('stroke-dashoffset')) /
      Number(circle.getAttribute('stroke-dasharray'))
    );
  };

  it('is full at the start, half at halfway and empty at the end', async () => {
    const { user } = setup();
    await user.click(modeButton('short break'));
    expect(usedUp()).toBeCloseTo(0);

    await user.click(screen.getByRole('button', { name: 'start' }));
    advance(150_000);
    expect(time()).toHaveTextContent('02:30');
    expect(usedUp()).toBeCloseTo(0.5, 2);

    advance(150_000);
    expect(time()).toHaveTextContent('00:00');
    expect(usedUp()).toBeCloseTo(1);
  });

  it('holds its place while paused', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'start' }));
    advance(5 * 60_000);
    await user.click(screen.getByRole('button', { name: 'pause' }));
    const paused = usedUp();
    expect(paused).toBeCloseTo(0.2, 2);
    advance(60_000);
    expect(usedUp()).toBe(paused);
  });
});

describe('settings', () => {
  const openSettings = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('button', { name: 'Settings' }));

  it('applies new lengths, font and colour, and saves them', async () => {
    const { user } = setup();
    await openSettings(user);
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    for (const [label, minutes] of [
      ['pomodoro', '30'],
      ['short break', '7'],
      ['long break', '20'],
    ]) {
      const field = within(dialog).getByLabelText(label);
      await user.clear(field);
      await user.type(field, minutes);
    }
    await user.click(within(dialog).getByRole('radio', { name: 'Space Mono' }));
    await user.click(within(dialog).getByRole('radio', { name: 'Cyan' }));
    await user.click(within(dialog).getByRole('button', { name: 'Apply' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(time()).toHaveTextContent('30:00');
    expect(document.documentElement).toHaveAttribute('data-font', 'mono');
    expect(document.documentElement).toHaveAttribute('data-color', 'cyan');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toMatchObject({
      minutes: { pomodoro: 30, 'short-break': 7, 'long-break': 20 },
      font: 'mono',
      color: 'cyan',
    });

    // Each mode now starts from its own saved length
    await user.click(modeButton('short break'));
    expect(time()).toHaveTextContent('07:00');
    await user.click(modeButton('long break'));
    expect(time()).toHaveTextContent('20:00');
    await user.click(modeButton('pomodoro'));
    expect(time()).toHaveTextContent('30:00');
  });

  it('discards changes when closed without Apply', async () => {
    const { user } = setup();
    await openSettings(user);
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    await user.click(within(dialog).getByRole('radio', { name: 'Purple' }));
    await user.click(within(dialog).getByRole('button', { name: 'Close settings' }));

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    await openSettings(user);
    expect(screen.getByRole('radio', { name: 'Red' })).toBeChecked();
  });

  it('clamps typed lengths to 1–99', async () => {
    const { user } = setup();
    await openSettings(user);
    const pomodoro = screen.getByLabelText('pomodoro');
    await user.clear(pomodoro);
    await user.type(pomodoro, '150');
    await user.tab();
    expect(pomodoro).toHaveValue(99);
  });

  it('keeps a running timer going when only the colour changes', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'start' }));
    advance(10_000);
    await openSettings(user);
    await user.click(screen.getByRole('radio', { name: 'Purple' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByRole('button', { name: 'pause' })).toBeInTheDocument();
    expect(time()).toHaveTextContent('24:50');
  });

  it('loads saved settings on start', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        minutes: { ...DEFAULT_SETTINGS.minutes, pomodoro: 45 },
      }),
    );
    setup();
    expect(time()).toHaveTextContent('45:00');
  });
});
