'use client';

import { cn } from '@/shared/utils/cn';

export type HomeMode = 'host' | 'join';

const MODES: readonly { value: HomeMode; label: string }[] = [
  { value: 'host', label: 'Host a game' },
  { value: 'join', label: 'Join a game' },
];

type Props = {
  mode: HomeMode;
  onChange: (mode: HomeMode) => void;
};

/** Two radios styled as one gold slider. Arrow keys move between them, as radios do. */
export function ModeSwitch({ mode, onChange }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Host or join</legend>
      <div className="relative grid grid-cols-2 rounded-pill border border-brass/30 bg-ink-950 p-1">
        <span
          aria-hidden
          className={cn(
            'absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-pill foil-surface transition-[translate] duration-300 ease-camera',
            mode === 'join' && 'translate-x-full',
          )}
        />
        {MODES.map(({ value, label }) => (
          <label
            key={value}
            className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-pill outline-brass has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
          >
            <input
              type="radio"
              name="home-mode"
              value={value}
              checked={mode === value}
              onChange={() => onChange(value)}
              className="sr-only"
            />
            <span
              className={cn(
                'font-display text-base font-semibold tracking-[0.12em] uppercase transition-colors duration-200',
                mode === value ? 'text-ink-950' : 'text-paper-muted hover:text-paper',
              )}
            >
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
