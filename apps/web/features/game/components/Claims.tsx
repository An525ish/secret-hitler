'use client';

import type { Policy, PlayerView } from '@secret-hitler/core';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../hooks/useGameActions';
import { claimActions, claimHandSize, formatClaimLabel } from '../utils/claims';

/** The claimed hand as tiny faces, Liberals first: "2F 1L" reads as dove, lizard, lizard. */
function HandFaces({ liberals, handSize }: { liberals: number; handSize: number }) {
  const hand = Array.from({ length: handSize }, (_, i): Policy =>
    i < liberals ? 'liberal' : 'fascist',
  );
  return (
    <span aria-hidden className="flex gap-0.5">
      {hand.map((policy, i) => {
        const { icon: Icon, surface } = ROLE_META[policy];
        return (
          <span
            key={i}
            className={cn('grid h-3.5 w-2.5 place-items-center rounded-xs border', surface)}
          >
            <Icon className="size-[0.4375rem] text-paper" />
          </span>
        );
      })}
    </span>
  );
}

type Props = {
  game: PlayerView;
  /** Next to a turn's move: on a wide screen the chips stack two by two in a side column. */
  beside?: boolean;
};

/** One-tap chips for the last session's President or Chancellor to say what they saw. */
export function Claims({ game, beside = false }: Props) {
  const claims = claimActions(game);
  const { act, pending } = useGameActions();
  if (claims.length === 0) return null;

  const handSize = claimHandSize(claims);

  return (
    // `data-claims` tells the tray to keep this block's height (5rem) out of the move's room.
    <div
      data-claims
      className={cn('flex flex-col gap-1', beside && '@[40rem]:w-72 @[40rem]:shrink-0')}
    >
      <p className="text-center text-xs/4 text-paper-muted">What did you see?</p>
      {/* One row even at 320 px: the claims tray is only a strip above the stage. */}
      <ul
        aria-label="Claim what you saw"
        className={cn(
          'mx-auto grid w-full max-w-[28rem] auto-cols-[minmax(0,1fr)] grid-flow-col gap-2',
          beside && '@[40rem]:grid-flow-row @[40rem]:grid-cols-2',
        )}
      >
        {claims.map((a) => (
          <li key={a.liberals}>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                haptic('tap');
                act({ type: 'claim', liberals: a.liberals });
              }}
              className={cn(
                'flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-pill border border-paper/15 bg-ink-900/80 px-1',
                'text-xs/4 font-semibold whitespace-nowrap text-paper tabular-nums',
                'transition-[scale] duration-150 hover:border-brass/60 active:scale-97 disabled:cursor-not-allowed disabled:opacity-60',
              )}
            >
              <HandFaces liberals={a.liberals} handSize={handSize} />
              {formatClaimLabel(a.liberals, handSize)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
