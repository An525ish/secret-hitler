'use client';

import { useState, type CSSProperties } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { PolicyFaceSvg } from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../hooks/useGameActions';
import { claimChoices, madeClaim, type ClaimChoice } from '../utils/claims';

type TileState = 'open' | 'claimed' | 'receded';

/** The hand held up: mini faces, Liberals first, turned about a point under the middle card. */
function Hand({ hand }: { hand: ClaimChoice['hand'] }) {
  const middle = (hand.length - 1) / 2;
  return (
    <span aria-hidden className="claim-fan">
      {hand.map((policy, i) => (
        <span key={i} className="claim-face" style={{ '--claim-i': i - middle } as CSSProperties}>
          <PolicyFaceSvg policy={policy} className="block size-full" />
        </span>
      ))}
    </span>
  );
}

type PickerProps = {
  choices: ClaimChoice[];
  beside: boolean;
  /** The claim the view already holds, kept stamped for a moment by `useClaimHold`. */
  made: number | null;
};

/** Mounted while claims are open or held, so each session's picker starts with nothing said. */
function Picker({ choices, beside, made }: PickerProps) {
  const { act, pending } = useGameActions();
  // The tapped choice is stamped while the server answers and after an ok, then by the view's
  // own claim until the hold ends; a refusal (pending over, no ok) frees the tiles again.
  const [said, setSaid] = useState<{ liberals: number; ok: boolean } | null>(null);
  const claimed = made ?? (said && (pending || said.ok) ? said.liberals : null);

  const stateOf = (liberals: number): TileState => {
    if (claimed === null) return 'open';
    return claimed === liberals ? 'claimed' : 'receded';
  };

  return (
    // Beside a move (medium and wide only) the block sizes itself to the move's room.
    <div
      data-beside={beside || undefined}
      data-choices={choices.length}
      style={{ '--claim-n': choices.length } as CSSProperties}
      className="claim-picker"
    >
      <p className="claim-prompt">What did you see?</p>
      <ul
        aria-label="Claim what you saw"
        data-cards={choices[0]?.hand.length}
        className="claim-row"
      >
        {choices.map(({ liberals, hand, label, name }) => {
          const state = stateOf(liberals);
          return (
            <li key={liberals} className="flex">
              <button
                type="button"
                aria-label={name}
                data-state={state}
                disabled={pending || claimed !== null}
                onClick={() => {
                  haptic('tap');
                  setSaid({ liberals, ok: false });
                  act({ type: 'claim', liberals }, () => setSaid((s) => s && { ...s, ok: true }));
                }}
                className="claim-tile no-callout"
              >
                <Hand hand={hand} />
                <span className="claim-label">{label}</span>
                {state === 'claimed' && (
                  <span
                    aria-hidden
                    className={cn(
                      'absolute top-[calc(0.25rem+var(--face-w)*0.78)] left-1/2 -translate-1/2',
                      'stamp bg-ink-950/85 px-1! text-[length:max(0.5625rem,calc(var(--face-w)*0.3))] leading-none font-bold tracking-[0.12em]! whitespace-nowrap text-brass',
                      'transition-[scale,opacity] duration-150 ease-out starting:scale-130 starting:opacity-0',
                    )}
                  >
                    Claimed
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Props = {
  game: PlayerView;
  /** Next to a turn's move, from the medium tier: four tiles sit two by two in a side column. */
  beside?: boolean;
  /** From `useClaimHold`: the log index of the claim you just made, while it stays stamped. */
  held?: number | null;
};

/**
 * What the last session's President or Chancellor says they saw: one tile per hand they can
 * claim, each a small fan of policy faces. One tap claims it.
 */
export function Claims({ game, beside = false, held = null }: Props) {
  const made = held === null ? null : madeClaim(game, held);
  const choices = made?.choices ?? claimChoices(game);
  if (choices.length === 0) return null;
  return <Picker choices={choices} beside={beside} made={made?.liberals ?? null} />;
}
