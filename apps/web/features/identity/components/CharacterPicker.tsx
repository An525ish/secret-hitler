'use client';

import { CHARACTERS } from '@/shared/components/art';
import { Avatar } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

type Props = {
  avatar: number;
  onPick: (avatar: number) => void;
  /** Characters other players hold, by avatar, with the holder's name. They can't be picked. */
  takenBy?: ReadonlyMap<number, string> | undefined;
  legend: string;
  /** For a caller whose heading already says it (a dialog title). */
  hideLegend?: boolean;
};

export function CharacterPicker({ avatar, onPick, takenBy, legend, hideLegend = false }: Props) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend
        className={cn(
          'mb-3.5 font-display text-sm uppercase tracking-[0.2em] text-paper-muted',
          hideLegend && 'sr-only',
        )}
      >
        {legend}
      </legend>
      <div className="grid grid-cols-6 gap-y-2">
        {CHARACTERS.map((character, i) => {
          const owner = takenBy?.get(i);
          const picked = i === avatar;
          return (
            <label
              key={character.id}
              className={cn(
                'flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 px-1',
                owner ? 'cursor-not-allowed' : 'cursor-pointer',
              )}
            >
              <input
                type="radio"
                name="avatar"
                value={i}
                checked={picked}
                onChange={() => {
                  if (!owner) onPick(i);
                }}
                aria-label={owner ? `${character.label}, taken by ${owner}` : character.label}
                aria-disabled={owner ? true : undefined}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'grid aspect-square w-full max-w-16 rounded-pill ring-1 ring-brass/25 transition-[translate,scale,opacity] duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brass',
                  picked && '-translate-y-0.5 ring-2 ring-brass ring-offset-2 ring-offset-ink-950',
                  !picked && !owner && 'opacity-60 hover:opacity-90 active:scale-95',
                  owner && 'opacity-25 ring-ink-600',
                )}
              >
                <Avatar avatar={i} size="sm" className="size-full!" />
              </span>
              {owner ? (
                <span
                  aria-hidden
                  className="w-full truncate text-center font-display text-[0.625rem] leading-tight font-semibold tracking-[0.06em] text-paper-muted uppercase"
                >
                  {owner}
                </span>
              ) : (
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 rotate-45 bg-brass transition-opacity duration-150',
                    !picked && 'opacity-0',
                  )}
                />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
