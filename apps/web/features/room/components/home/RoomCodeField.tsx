'use client';

import { useState } from 'react';
import { ROOM_CODE_LENGTH } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';

type Props = {
  id: string;
  value: string;
  onChange: (code: string) => void;
  error: string | null;
};

/**
 * Split-flap code tiles, as tall as the large button they sit beside. One real text input lies
 * invisibly over them, so typing, paste, autofill and screen readers all work on a plain field.
 */
export function RoomCodeField({ id, value, onChange, error }: Props) {
  const [focused, setFocused] = useState(false);
  const errorId = `${id}-error`;
  const next = Math.min(value.length, ROOM_CODE_LENGTH - 1);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <label htmlFor={id} className="sr-only">
        Room code
      </label>
      <div className="relative">
        <div aria-hidden className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {Array.from({ length: ROOM_CODE_LENGTH }, (_, i) => {
            const char = value[i];
            return (
              <span
                key={i}
                className={cn(
                  'relative grid h-14 place-items-center overflow-hidden rounded-card border-2 perspective-near field-engraved after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-ink-950',
                  focused && i === next
                    ? 'border-brass'
                    : error
                      ? 'border-fascist'
                      : 'border-ink-700',
                )}
              >
                {char ? (
                  <span
                    key={char}
                    className="font-display text-3xl font-bold text-paper transition-[transform,opacity] duration-200 ease-out starting:-rotate-x-90 starting:opacity-0"
                  >
                    {char}
                  </span>
                ) : (
                  <span className="h-0.5 w-3 rounded-pill bg-ink-600" />
                )}
              </span>
            );
          })}
        </div>
        <input
          id={id}
          type="text"
          value={value}
          maxLength={ROOM_CODE_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) =>
            onChange(
              e.target.value
                .toUpperCase()
                .replace(/[^A-Z]/g, '')
                .slice(0, ROOM_CODE_LENGTH),
            )
          }
          className="absolute inset-0 size-full cursor-text text-base opacity-0"
        />
      </div>
      {error && (
        <p id={errorId} className="text-sm text-fascist">
          {error}
        </p>
      )}
    </div>
  );
}
