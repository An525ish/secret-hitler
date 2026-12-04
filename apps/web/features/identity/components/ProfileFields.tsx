'use client';

import { useId } from 'react';
import { AVATAR_COUNT, NAME_MAX } from '@secret-hitler/core';
import { Avatar } from '@/shared/components/ui';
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
  const preview = name.trim() || '?';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor={nameId} className="text-sm font-medium text-paper-muted">
          Your name
        </label>
        <input
          id={nameId}
          value={name}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          enterKeyHint="go"
          placeholder="Sam"
          onChange={(e) => onChange(e.target.value, avatar)}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? errorId : undefined}
          className="min-h-12 rounded-card border-2 border-ink-600 bg-ink-900 px-4 text-lg text-paper placeholder:text-ink-600 focus:border-brass aria-invalid:border-fascist"
        />
        {nameError && (
          <p id={errorId} className="text-sm text-fascist">
            {nameError}
          </p>
        )}
      </div>
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-medium text-paper-muted">Your color</legend>
        <div className="-mx-1 flex snap-x gap-1 overflow-x-auto px-1 pb-2">
          {Array.from({ length: AVATAR_COUNT }, (_, i) => (
            <label
              key={i}
              className={cn(
                'grid size-12 shrink-0 cursor-pointer snap-start place-items-center rounded-pill border-2 has-focus-visible:outline-3 has-focus-visible:outline-brass',
                i === avatar ? 'border-brass' : 'border-transparent',
              )}
            >
              <input
                type="radio"
                name="avatar"
                value={i}
                checked={i === avatar}
                onChange={() => onChange(name, i)}
                aria-label={`Color ${i + 1}`}
                className="sr-only"
              />
              <Avatar name={preview} avatar={i} size="sm" className="size-10" />
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
