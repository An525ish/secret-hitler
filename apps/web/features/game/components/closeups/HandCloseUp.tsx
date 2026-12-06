'use client';

import type { CSSProperties } from 'react';
import type { PlayerId, PlayerView } from '@secret-hitler/core';
import { Button, PolicyCard } from '@/shared/components/ui';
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
};

const PLAQUE = {
  discard: { label: 'Discard', tone: 'border border-fascist bg-fascist-deep text-paper' },
  enact: { label: 'Enact', tone: 'border border-brass-strong foil-surface text-ink-950' },
} as const;

/**
 * Your policies, face down in the opened dispatch box. Tap one to pick it, hold one to tilt it up
 * and look, then hold the caption's commit or swipe the card up. A Chancellor with veto
 * unlocked can also propose a veto.
 */
export function HandCloseUp({ game, hostId, kind, pick, onChoose }: Props) {
  const { act, pending } = useGameActions();
  const hand = game.hand ?? [];
  const canVeto = game.actions.some((a) => a.type === 'proposeVeto');
  const plaque = PLAQUE[kind];

  // The caption's own intent for this card, so a swipe sends exactly what the hold would.
  const commit = (index: number) => {
    const intent = primaryFor({ game, hostId, pick: index })?.intent;
    if (pending || intent?.kind !== 'act') return;
    onChoose(index);
    act(intent.payload, () => haptic('confirm'));
  };

  return (
    <div
      style={{ '--n': hand.length } as CSSProperties}
      className={cn(
        '@container flex w-full flex-col items-center gap-3 @[40rem]:flex-row @[40rem]:justify-center',
        // On phones "Propose veto" sits under the box, so the cards leave it a row.
        canVeto && '[--veto-h:3.75rem] @[40rem]:[--veto-h:0rem]',
        // A 5:7 card as tall as the tray's room leaves under the box's rim and the picked
        // card's rise, and narrow enough that the whole hand fits across the box's well.
        '[--card-w:clamp(2.5rem,min((var(--room)_-_2rem_-_var(--veto-h,0rem))*5/7,(100cqw_-_1.625rem_-_(var(--n)_-_1)*0.5rem)/var(--n)),7rem)]',
      )}
    >
      <div className="max-w-full dispatch-box">
        <ul className="flex justify-center gap-2">
          {hand.map((policy, i) => (
            <li key={i}>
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
                      'rounded-pill px-2 py-0.5 text-[0.625rem]/4 font-semibold tracking-[0.14em] uppercase',
                      plaque.tone,
                    )}
                  >
                    {plaque.label}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      </div>
      {canVeto && (
        <Button variant="secondary" disabled={pending} onClick={() => act({ type: 'proposeVeto' })}>
          Propose veto
        </Button>
      )}
    </div>
  );
}
