'use client';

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

const STAMP = {
  discard: { label: 'Discard', tone: 'text-fascist' },
  enact: { label: 'Enact', tone: 'text-paper' },
} as const;

/**
 * Your policies, face down. Tap one to pick it, hold one to look at it, then hold the bottom
 * bar's commit or swipe the card up. A Chancellor with veto unlocked can also propose a veto.
 */
export function HandCloseUp({ game, hostId, kind, pick, onChoose }: Props) {
  const { act, pending } = useGameActions();
  const hand = game.hand ?? [];
  const canVeto = game.actions.some((a) => a.type === 'proposeVeto');
  const stamp = STAMP[kind];

  // The bottom bar's own intent for this card, so a swipe sends exactly what the hold would.
  const commit = (index: number) => {
    const intent = primaryFor({ game, hostId, pick: index })?.intent;
    if (pending || intent?.kind !== 'act') return;
    onChoose(index);
    act(intent.payload, () => haptic('confirm'));
  };

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-center gap-3',
        // On phones "Propose veto" wraps under the cards, so they leave it a row.
        canVeto && '[--veto-h:3.75rem] @[40rem]:[--veto-h:0rem]',
      )}
    >
      {/* A 5:7 card as tall as the tray leaves under its title, padding and the rise above. */}
      <ul
        className={cn(
          'flex justify-center pt-3',
          '[--card-w:clamp(2.5rem,(var(--cover)*var(--stage-h)_-_4.25rem_-_var(--veto-h,0rem))*5/7,6rem)]',
          hand.length > 2 ? 'gap-2 @[22.5rem]:gap-3' : 'gap-3',
        )}
      >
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
                <span className={cn('stamp bg-ink-950/85 text-sm', stamp.tone)}>{stamp.label}</span>
              }
            />
          </li>
        ))}
      </ul>
      {canVeto && (
        <Button variant="secondary" disabled={pending} onClick={() => act({ type: 'proposeVeto' })}>
          Propose veto
        </Button>
      )}
    </div>
  );
}
