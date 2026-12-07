'use client';

import { useState } from 'react';
import { VETO_UNLOCK } from '@secret-hitler/core';
import { MomentPoster, Register } from '@/features/game';
import { Button } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { REGISTERS } from '../utils/games';
import { Section } from './Section';

const WIDTHS = {
  desktop: 'w-[min(64rem,calc(100vw-2rem))]',
  phone: 'w-[23.5rem] max-w-[calc(100vw-2rem)]',
} as const;

type Example = (typeof REGISTERS)[number];

const titleOf = ({ game, moment }: Example) => {
  if (moment.chaos) return 'Chaos';
  if (moment.policy === 'liberal') return 'Liberal';
  if (game.board.fascist >= VETO_UNLOCK) return 'Fascist, veto unlocked';
  return game.board.powers[game.board.fascist - 1] ? 'Fascist with a power' : 'Fascist';
};

/**
 * Dev only: the Assembly Register for each kind of enactment, at desktop or phone width, and
 * full screen as the table sees it (tap or Skip to close).
 */
export function RegisterGallery() {
  const [run, setRun] = useState(0);
  const [width, setWidth] = useState<keyof typeof WIDTHS>('desktop');
  const [open, setOpen] = useState<Example | null>(null);

  return (
    <Section title="Assembly Register">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setRun((n) => n + 1)}>
          Run them again
        </Button>
        <Button
          variant="secondary"
          aria-pressed={width === 'phone'}
          onClick={() => setWidth((w) => (w === 'phone' ? 'desktop' : 'phone'))}
        >
          Phone width
        </Button>
      </div>
      {REGISTERS.map((example) => (
        <figure
          key={example.moment.at + titleOf(example)}
          className={cn('flex flex-col gap-2 self-center', WIDTHS[width])}
        >
          <figcaption className="flex items-center justify-between gap-2 text-xs text-paper-muted">
            {titleOf(example)}
            <Button variant="ghost" onClick={() => setOpen(example)}>
              Full screen: {titleOf(example)}
            </Button>
          </figcaption>
          <div className="flex justify-center rounded-card bg-ink-950 p-4 @container">
            <Register key={run} game={example.game} moment={example.moment} />
          </div>
        </figure>
      ))}
      {open && (
        <MomentPoster
          moment={open.moment}
          game={open.game}
          tier="compact"
          onDone={() => setOpen(null)}
        />
      )}
    </Section>
  );
}
