'use client';

import { useId } from 'react';
import { NAME_MAX } from '@secret-hitler/core';
import { Input } from '@/shared/components/ui';
import { CharacterPicker } from './CharacterPicker';

type Props = {
  name: string;
  avatar: number;
  onChange: (name: string, avatar: number) => void;
  nameError?: string | null;
  /** Characters already seated in the room you're joining. Can't be picked. */
  takenBy?: ReadonlyMap<number, string>;
};

export function ProfileFields({
  name,
  avatar,
  onChange,
  nameError = null,
  takenBy,
}: Props) {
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
      <CharacterPicker
        avatar={avatar}
        onPick={(a) => onChange(name, a)}
        takenBy={takenBy}
        legend="Pick your character"
      />
    </div>
  );
}
