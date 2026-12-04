'use client';

import { useState } from 'react';
import type { Vote as Ballot } from '@secret-hitler/core';
import { Button, VoteCard } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../../hooks/useGameActions';

const BALLOTS: Ballot[] = ['ja', 'nein'];
const LABEL: Record<Ballot, string> = { ja: 'Ja!', nein: 'Nein' };

export function Vote() {
  const { act, pending } = useGameActions();
  const [choice, setChoice] = useState<Ballot | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Your vote" className="flex justify-center gap-4">
        {BALLOTS.map((b) => (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={choice === b}
            aria-label={LABEL[b]}
            onClick={() => setChoice(b)}
            className={cn(
              'rounded-card transition-transform duration-200 ease-spring active:scale-97',
              choice === b
                ? '-translate-y-2 ring-3 ring-brass ring-offset-2 ring-offset-ink-900'
                : choice && 'opacity-60',
            )}
          >
            <VoteCard vote={b} />
          </button>
        ))}
      </div>
      <Button
        size="lg"
        disabled={!choice}
        loading={pending}
        onClick={() => choice && act({ type: 'vote', vote: choice }, () => haptic('confirm'))}
      >
        {choice ? `Vote ${LABEL[choice]}` : 'Pick a card'}
      </Button>
    </div>
  );
}
