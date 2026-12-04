'use client';

import type { PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../hooks/useGameActions';
import { claimActions, claimHandSize, formatClaimLabel } from '../utils/claims';

/** One-tap chips for the last session's President or Chancellor to say what they saw. */
export function Claims({ game }: { game: PlayerView }) {
  const claims = claimActions(game);
  const { act, pending } = useGameActions();
  if (claims.length === 0) return null;

  const handSize = claimHandSize(claims);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-center text-sm text-paper-muted">What did you see?</p>
      <ul aria-label="Claim what you saw" className="flex flex-wrap justify-center gap-2">
        {claims.map((a) => {
          const label = formatClaimLabel(a.liberals, handSize);
          return (
            <li key={a.liberals}>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  haptic('tap');
                  act({ type: 'claim', liberals: a.liberals });
                }}
                className={cn(
                  'min-h-11 min-w-11 rounded-pill border-2 px-4 font-display text-base font-bold tracking-wide uppercase',
                  'border-ink-600 bg-ink-800 text-paper transition-[transform,border-color,background-color] duration-150',
                  'hover:border-paper-muted active:scale-97 disabled:cursor-not-allowed disabled:opacity-60',
                )}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
