'use client';

import { useEffect, useRef, useState } from 'react';
import {
  COLORS,
  FONTS,
  MODES,
  MAX_MINUTES,
  MIN_MINUTES,
  clampMinutes,
  type Color,
  type Font,
  type Mode,
  type Settings,
} from '@/lib/settings';
import { ArrowIcon, CheckIcon, CloseIcon } from './icons';
import { MODE_LABELS } from './mode-tabs';

const FONT_NAMES: Record<Font, string> = {
  sans: 'Kumbh Sans',
  serif: 'Roboto Slab',
  mono: 'Space Mono',
};
const COLOR_NAMES: Record<Color, string> = { red: 'Red', cyan: 'Cyan', purple: 'Purple' };

type Props = {
  open: boolean;
  settings: Settings;
  onApply: (settings: Settings) => void;
  onClose: () => void;
};

// A native modal <dialog>: focus is trapped and returns to the settings button
// on close, Esc closes, the rest of the page is inert. Closing without Apply
// discards the changes (the parent remounts this with a fresh draft).
export function SettingsDialog({ open, settings, onApply, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(settings);
  // What each input shows while typing ('' allowed); clamped into draft on blur
  const [typed, setTyped] = useState(() => toText(settings.minutes));

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  function commitMinutes(mode: Mode, text: string) {
    const value = text.trim() === '' ? draft.minutes[mode] : clampMinutes(Number(text));
    setDraft((d) => ({ ...d, minutes: { ...d.minutes, [mode]: value } }));
    setTyped((t) => ({ ...t, [mode]: String(value) }));
  }

  function step(mode: Mode, by: number) {
    commitMinutes(mode, String(clampMinutes(draft.minutes[mode] + by)));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Typed but not yet blurred (Enter in an input): include it
    const minutes = { ...draft.minutes };
    for (const mode of MODES) {
      if (typed[mode].trim() !== '') minutes[mode] = clampMinutes(Number(typed[mode]));
    }
    onApply({ ...draft, minutes });
  }

  return (
    <dialog ref={ref} className="settings" aria-labelledby="settings-title" onClose={onClose}>
      <form className="settings__form" onSubmit={submit} noValidate>
        <div className="settings__card">
          <div className="settings__header">
            <h2 id="settings-title" className="settings__title">
              Settings
            </h2>
            <button
              type="button"
              className="settings__close"
              aria-label="Close settings"
              onClick={() => ref.current?.close()}
            >
              <CloseIcon />
            </button>
          </div>

          <fieldset className="settings__section settings__section--time">
            <legend className="settings__heading">
              Time <span className="settings__unit">(minutes)</span>
            </legend>
            <div className="settings__times">
              {MODES.map((mode) => (
                <div className="time-field" key={mode}>
                  <label className="time-field__label" htmlFor={`minutes-${mode}`}>
                    {MODE_LABELS[mode]}
                  </label>
                  <div className="time-field__box">
                    <input
                      id={`minutes-${mode}`}
                      className="time-field__input"
                      type="number"
                      inputMode="numeric"
                      min={MIN_MINUTES}
                      max={MAX_MINUTES}
                      step={1}
                      value={typed[mode]}
                      onChange={(e) => setTyped((t) => ({ ...t, [mode]: e.target.value }))}
                      onBlur={(e) => commitMinutes(mode, e.target.value)}
                    />
                    {/* Mouse shortcuts only: the input itself takes ↑/↓ keys */}
                    <div className="time-field__arrows" aria-hidden="true">
                      <button type="button" tabIndex={-1} onClick={() => step(mode, 1)}>
                        <ArrowIcon direction="up" />
                      </button>
                      <button type="button" tabIndex={-1} onClick={() => step(mode, -1)}>
                        <ArrowIcon direction="down" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset className="settings__section">
            <legend className="settings__heading">Font</legend>
            <div className="settings__options">
              {FONTS.map((font) => (
                <label key={font} className="option option--font" data-font-option={font}>
                  <input
                    className="visually-hidden"
                    type="radio"
                    name="font"
                    value={font}
                    checked={draft.font === font}
                    onChange={() => setDraft((d) => ({ ...d, font }))}
                  />
                  <span aria-hidden="true">Aa</span>
                  <span className="visually-hidden">{FONT_NAMES[font]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="settings__section">
            <legend className="settings__heading">Color</legend>
            <div className="settings__options">
              {COLORS.map((color) => (
                <label key={color} className="option option--color" data-color-option={color}>
                  <input
                    className="visually-hidden"
                    type="radio"
                    name="color"
                    value={color}
                    checked={draft.color === color}
                    onChange={() => setDraft((d) => ({ ...d, color }))}
                  />
                  <CheckIcon />
                  <span className="visually-hidden">{COLOR_NAMES[color]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <button type="submit" className="settings__apply">
          Apply
        </button>
      </form>
    </dialog>
  );
}

function toText(minutes: Settings['minutes']): Record<Mode, string> {
  return {
    pomodoro: String(minutes.pomodoro),
    'short-break': String(minutes['short-break']),
    'long-break': String(minutes['long-break']),
  };
}
