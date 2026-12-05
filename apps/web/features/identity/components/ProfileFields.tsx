'use client';

import { useId } from 'react';
import { NAME_MAX } from '@secret-hitler/core';
import { CHARACTERS } from '@/shared/components/art';
import { Avatar, Input } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

type Props = {
  name: string;
  avatar: number;
  onChange: (name: string, avatar: number) => void;
  nameError?: string | null;
};

export function ProfileFields({ name, avatar, onChange, nameError = null }: Props) {
  const nameId = useId();
  const errorId = useId();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label
          htmlFor={nameId}
          className="font-display text-sm uppercase tracking-[0.2em] text-paper-muted"
        >
          Your name
        </label>
        <Input
          id={nameId}
          value={name}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          enterKeyHint="go"
          placeholder="Sam"
          onChange={(e) => onChange(e.target.value, avatar)}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? errorId : undefined}
        />
        {nameError && (
          <p id={errorId} className="text-sm text-fascist">
            {nameError}
          </p>
        )}
      </div>
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-3.5 font-display text-sm uppercase tracking-[0.2em] text-paper-muted">
          Pick your character
        </legend>
        <div className="grid grid-cols-6 gap-y-2">
          {CHARACTERS.map((character, i) => (
            <label
              key={character.id}
              className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 px-1"
            >
              <input
                type="radio"
                name="avatar"
                value={i}
                checked={i === avatar}
                onChange={() => onChange(name, i)}
                aria-label={character.label}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'grid aspect-square w-full max-w-16 rounded-pill ring-1 ring-brass/25 transition-[translate,scale,opacity] duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brass active:scale-95',
                  i === avatar
                    ? '-translate-y-0.5 ring-2 ring-brass ring-offset-2 ring-offset-ink-950'
                    : 'opacity-60 hover:opacity-90',
                )}
              >
                <Avatar avatar={i} size="sm" className="size-full!" />
              </span>
              <span
                aria-hidden
                className={cn(
                  'size-1.5 rotate-45 bg-brass transition-opacity duration-150',
                  i !== avatar && 'opacity-0',
                )}
              />
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
