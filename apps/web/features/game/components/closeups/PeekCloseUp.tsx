'use client';

import { useId } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { PolicyCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { usePeekHold } from '@/shared/hooks/usePeekHold';
import { cn } from '@/shared/utils/cn';

type Props = { game: PlayerView };

/** The fan: the top card on the left, each card on its own wrapper since `tilt-card` owns rotate. */
const FAN = ['-rotate-6 translate-y-1', '-ml-4', '-ml-4 rotate-6 translate-y-1'];

/**
 * The top three policies, face down in a fan on the tray. One hold over the fan stands all three
 * up with their faces showing, top card first; letting go lays them down and unmounts the faces.
 * "Done" is the caption's commit.
 */
export function PeekCloseUp({ game }: Props) {
  const peek = usePeekHold();
  const readoutId = useId();
  const policies = game.peek ?? [];

  return (
    // Like the hand: a lying card needs about 64% of its height and the fan pulls up over the
    // rest; held it stands up over the title. The room left under the hint line and the fan's
    // drop, the fan's overlap across.
    <div className="@container flex w-full flex-col items-center gap-1 [--card-w:clamp(2.5rem,min((var(--room)_-_1.5rem)*5/7/0.64,(100cqw_+_1rem)/3),7rem)] [--card-h:calc(var(--card-w)*7/5)]">
      <button
        type="button"
        aria-label="Hold to see the top three policies"
        aria-expanded={peek.revealed}
        aria-controls={readoutId}
        {...peek.handlers}
        className="no-callout flex touch-none justify-center rounded-card px-2 -mt-[calc(var(--card-h)*0.36)] select-none active:scale-99"
      >
        {policies.map((policy, i) => (
          <span key={i} aria-hidden className={cn('tilt-row block', FAN[i])}>
            <span data-held={peek.revealed || undefined} className="tilt-card block">
              {/* Keyed apart, so the face mounts fresh instead of flipping over. */}
              {peek.revealed ? (
                <PolicyCard key="face" policy={policy} size="fluid" />
              ) : (
                <PolicyCard key="back" policy={null} size="fluid" />
              )}
            </span>
          </span>
        ))}
      </button>
      <p className="text-center text-xs/4 text-paper-muted">
        Hold to look. The top card is on the left.
      </p>
      <p id={readoutId} aria-live="polite" className="sr-only">
        {peek.revealed && `From the top: ${policies.map((p) => ROLE_META[p].label).join(', ')}.`}
      </p>
    </div>
  );
}
