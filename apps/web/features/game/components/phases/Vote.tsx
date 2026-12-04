'use client';

import { useState } from 'react';
import type { Vote as Ballot } from '@secret-hitler/core';
import { Check, X } from 'lucide-react';
import { Button } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../../hooks/useGameActions';

const BALLOTS: Ballot[] = ['ja', 'nein'];
const LABEL: Record<Ballot, string> = { ja: 'Ja!', nein: 'Nein' };

export function Vote() {
  const { act, pending } = useGameActions();
  const [choice, setChoice] = useState<Ballot | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Your vote" className="grid grid-cols-2 gap-3">
        {BALLOTS.map((b) => {
          const Icon = b === 'ja' ? Check : X;
          return (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={choice === b}
              aria-label={LABEL[b]}
              onClick={() => setChoice(b)}
              className={cn(
                'flex h-14 items-center justify-center gap-2 rounded-card border-2 font-display text-xl font-black tracking-wide uppercase transition-[scale,opacity,box-shadow] duration-200 ease-spring active:scale-97',
                b === 'ja'
                  ? 'surface-paper border-paper'
                  : 'border-paper-muted bg-ink-950 text-paper',
                choice === b && 'ring-3 ring-brass ring-offset-2 ring-offset-ink-900',
                choice && choice !== b && 'opacity-50',
              )}
            >
              <Icon aria-hidden className="size-6" strokeWidth={3} />
              {LABEL[b]}
            </button>
          );
        })}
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
