'use client';

import type { CSSProperties } from 'react';
import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { FlatInsignia } from '@/shared/components/art';
import { PolicyCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { useHold } from '@/shared/hooks/useHold';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../../hooks/useGameActions';
import { HOLD_MS, primaryFor, type TurnPick } from '../../utils/primary';
import { TiltCard } from './TiltCard';

type Props = {
  game: PlayerView;
  hostId: PlayerId;
  /** The President discards one of three, the Chancellor enacts one of two. */
  kind: 'discard' | 'enact';
  pick: TurnPick;
  onChoose: (next: TurnPick) => void;
  /** "Hold to look" over the fan. Off when open claims sit beside it. */
  hint?: boolean;
};

const STAMP = {
  discard: { label: 'Discard', tone: 'text-fascist' },
  enact: { label: 'Enact', tone: 'text-brass' },
} as const;

/** A slight fan, by hand size: each card turns on its own wrapper, since `tilt-card` owns rotate. */
const FAN: Record<number, readonly string[]> = {
  2: ['-rotate-3', 'rotate-3'],
  3: ['-rotate-4', '', 'rotate-4'],
};

/**
 * "Propose veto" at the fan's side: a narrow brass-rimmed key with the rails' veto cross. It
 * can't be taken back, so it's a hold like every commit: brass fills the key from below.
 */
function ProposeVeto({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  const { state, handlers } = useHold(onPress, HOLD_MS.commit, disabled);
  return (
    <button
      type="button"
      disabled={disabled}
      data-state={state}
      {...handlers}
      className="relative isolate flex min-h-14 w-18 shrink-0 touch-none flex-col items-center justify-center gap-1 overflow-hidden rounded-card border border-brass/70 bg-ink-900 px-1.5 py-2 text-center font-display text-[0.6875rem]/3.5 font-bold tracking-[0.12em] text-brass uppercase shadow-card no-callout transition-[scale] duration-150 hover:border-brass active:scale-97 disabled:opacity-60"
    >
      <span
        aria-hidden
        style={{ transitionDuration: state === 'holding' ? `${HOLD_MS.commit}ms` : '150ms' }}
        className={cn(
          'motion-essential absolute inset-0 -z-10 origin-bottom bg-brass/30 transition-[scale] ease-linear',
          state === 'idle' ? 'scale-y-0' : 'scale-y-100',
        )}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-1 rounded-[0.5rem] border border-brass/25"
      />
      <FlatInsignia name="veto" className="size-4" />
      Propose veto
      <span className="sr-only">, hold to confirm</span>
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
          '--above': hint ? '1.75rem' : '0rem',
          '--side': canVeto ? '5.25rem' : '0rem',
        } as CSSProperties
      }
      className={cn(
        '@container flex w-full flex-col items-center gap-3',
        // Held, a card straightens and tilts up into 84% of its height, and the fan's turned
        // corners dip 4% under it: 88% in all (`--span`, `CARD_SPAN` in `camera.ts`), so the row
        // tucks the rest and the hint stays clear. Flat under reduced motion, it needs its height
        // and the picked card's 8% lift. It is narrow enough that the hand and the veto key fit.
        '[--span:0.88] motion-reduce:[--span:1.12]',
        '[--card-w:clamp(2.5rem,min((var(--room)_-_var(--above))/var(--span)*5/7,(100cqw_-_var(--side)_-_(var(--n)_-_1)*0.75rem)/var(--n)),7.5rem)] [--card-h:calc(var(--card-w)*7/5)]',
      )}
    >
      {hint && (
        <p className="text-center text-xs/4 text-paper-muted">Hold to look. Tap one to {kind}.</p>
      )}
      <div className="flex max-w-full items-center justify-center gap-3">
        <ul className="mt-[calc(var(--card-h)*(var(--span)_-_1.04))] mb-[calc(var(--card-h)*0.04)] flex min-w-0 justify-center gap-3">
          {hand.map((policy, i) => (
            <li
              key={i}
              className={cn(
                'origin-bottom transition-[scale,opacity,rotate] duration-180 ease-spring has-[[data-held]]:rotate-0',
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
        {canVeto && <ProposeVeto disabled={pending} onPress={() => act({ type: 'proposeVeto' })} />}
      </div>
    </div>
  );
}
