'use client';

import type { CSSProperties } from 'react';
import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { FlatInsignia } from '@/shared/components/art';
import { PolicyCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../../hooks/useGameActions';
import { primaryFor, type TurnPick } from '../../utils/primary';
import { TiltCard } from './TiltCard';

type Props = {
  game: PlayerView;
  hostId: PlayerId;
  /** The President discards one of three, the Chancellor enacts one of two. */
  kind: 'discard' | 'enact';
  pick: TurnPick;
  onChoose: (next: TurnPick) => void;
  /** "Hold to look" under the fan. Off when open claims sit beside it. */
  hint?: boolean;
};

const STAMP = {
  discard: { label: 'Discard', tone: 'text-fascist' },
  enact: { label: 'Enact', tone: 'text-brass' },
} as const;

/** A slight fan, by hand size: each card turns on its own wrapper, since `tilt-card` owns rotate. */
const FAN: Record<number, readonly string[]> = {
  2: ['-rotate-3', 'rotate-3'],
  3: ['-rotate-5 translate-y-[5%]', '', 'rotate-5 translate-y-[5%]'],
};

/** "Propose veto" at the fan's side: a narrow brass-rimmed key with the rails' veto cross. */
function ProposeVeto({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPress}
      className="relative flex min-h-14 w-18 shrink-0 flex-col items-center justify-center gap-1 rounded-card border border-brass/70 bg-ink-900 px-1.5 py-2 text-center font-display text-[0.6875rem]/3.5 font-bold tracking-[0.12em] text-brass uppercase shadow-card transition-[scale] duration-150 hover:border-brass active:scale-97 disabled:opacity-60"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-1 rounded-[0.5rem] border border-brass/25"
      />
      <FlatInsignia name="veto" className="size-4" />
      Propose veto
    </button>
  );
}

/**
 * Your policies, face down and fanned on the tray. Tap one to pick it, hold one to tilt it up
 * and look, then hold the caption's commit or swipe the card up. The picked card lifts under a
 * stamp saying what happens to it; when you enact, the card you let go recedes. A Chancellor
 * with veto unlocked can also propose a veto, from the key beside the fan.
 */
export function HandCloseUp({ game, hostId, kind, pick, onChoose, hint = true }: Props) {
  const { act, pending } = useGameActions();
  const hand = game.hand ?? [];
  const canVeto = game.actions.some((a) => a.type === 'proposeVeto');
  const stamp = STAMP[kind];

  // The caption's own intent for this card, so a swipe sends exactly what the hold would.
  const commit = (index: number) => {
    const intent = primaryFor({ game, hostId, pick: index })?.intent;
    if (pending || intent?.kind !== 'act') return;
    onChoose(index);
    act(intent.payload, () => haptic('confirm'));
  };

  return (
    <div
      style={
        {
          '--n': hand.length,
          '--below': hint ? '1.5rem' : '0rem',
          '--side': canVeto ? '5.25rem' : '0rem',
        } as CSSProperties
      }
      className={cn(
        '@container flex w-full items-center justify-center gap-3',
        // A lying card shows about 64% of its height, so it only needs that much of the room
        // (less the fan's drop, the picked card's rise and the hint) and the row pulls up over
        // the rest, keeping the fan centred; held, it stands up over the title. It is narrow
        // enough that the hand and the veto key fit across the row.
        '[--card-w:clamp(2.5rem,min((var(--room)_-_1.5rem_-_var(--below))*5/7/0.64,(100cqw_-_var(--side)_-_(var(--n)_-_1)*0.75rem)/var(--n)),7.5rem)] [--card-h:calc(var(--card-w)*7/5)]',
      )}
    >
      <div className="flex min-w-0 flex-col items-center gap-2">
        <ul className="-mt-[calc(var(--card-h)*0.36)] flex justify-center gap-3">
          {hand.map((policy, i) => (
            <li
              key={i}
              className={cn(
                'origin-bottom transition-[scale,opacity] duration-180 ease-spring',
                FAN[hand.length]?.[i],
                kind === 'enact' &&
                  pick !== null &&
                  pick !== i &&
                  'scale-94 opacity-55 has-[[data-held]]:scale-100 has-[[data-held]]:opacity-100',
              )}
            >
              <TiltCard
                label={`Policy ${i + 1}`}
                face={<PolicyCard policy={policy} size="fluid" />}
                faceLabel={`${ROLE_META[policy].label} policy`}
                picked={pick === i}
                onPick={() => {
                  if (pick !== i) haptic('tap');
                  onChoose(pick === i ? null : i);
                }}
                onCommit={() => commit(i)}
                tag={
                  <span
                    className={cn(
                      'stamp translate-y-[110%] bg-ink-950/85 text-[0.6875rem]/4 font-bold transition-[scale,opacity] duration-150 ease-out starting:scale-130 starting:opacity-0 in-[.tilt-row:has([data-held])]:opacity-0',
                      stamp.tone,
                    )}
                  >
                    {stamp.label}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
        {hint && (
          <p className="text-center text-xs/4 text-paper-muted">Hold to look. Tap one to {kind}.</p>
        )}
      </div>
      {canVeto && <ProposeVeto disabled={pending} onPress={() => act({ type: 'proposeVeto' })} />}
    </div>
  );
}
