'use client';

import { useState } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { Button, PeekGuard, PolicyCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { useGameActions } from '../../hooks/useGameActions';

type Props = { game: PlayerView; office: 'president' | 'chancellor' };

/**
 * Hold a card to look at it, tap the button under it to choose. The President picks the
 * card to discard; the Chancellor picks the card to enact (we discard the other one).
 */
export function Legislate({ game, office }: Props) {
  const { act, pending } = useGameActions();
  const [picked, setPicked] = useState<number | null>(null);
  const hand = game.hand ?? [];
  const verb = office === 'president' ? 'Discard' : 'Enact';
  const canVeto = game.actions.some((a) => a.type === 'proposeVeto');

  const confirm = () => {
    if (picked === null) return;
    const index = office === 'president' ? picked : hand.length - 1 - picked;
    act({ type: 'discard', index });
  };

  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Your policies" className="flex justify-center gap-3">
        {hand.map((policy, i) => (
          <li key={i} className="flex flex-col items-center gap-2">
            <PeekGuard subject={`policy ${i + 1}`} className="aspect-5/7 w-24">
              <PolicyCard policy={policy} />
            </PeekGuard>
            <button
              type="button"
              aria-pressed={picked === i}
              onClick={() => setPicked(i)}
              className={cn(
                'min-h-11 w-24 rounded-pill border-2 text-sm font-semibold transition-colors',
                picked === i
                  ? 'border-brass bg-brass text-ink-950'
                  : 'border-ink-600 text-paper hover:border-paper-muted',
              )}
            >
              {verb} {i + 1}
            </button>
          </li>
        ))}
      </ul>
      <Button size="lg" disabled={picked === null} loading={pending} onClick={confirm}>
        {picked === null
          ? `Pick a policy to ${verb.toLowerCase()}`
          : `${verb} policy ${picked + 1}`}
      </Button>
      {canVeto && (
        <Button variant="secondary" disabled={pending} onClick={() => act({ type: 'proposeVeto' })}>
          Propose veto
        </Button>
      )}
    </div>
  );
}
