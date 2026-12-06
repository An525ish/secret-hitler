'use client';

import { useState } from 'react';
import { Register } from '@/features/game';
import { Button } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { REGISTERS } from '../utils/games';
import { Section } from './Section';

const WIDTHS = {
  desktop: 'w-[min(64rem,calc(100vw-2rem))]',
  phone: 'w-[23.5rem] max-w-[calc(100vw-2rem)]',
} as const;

const titleOf = ({ policy, chaos }: (typeof REGISTERS)[number]['moment']) =>
  chaos ? 'Chaos' : policy === 'liberal' ? 'Liberal' : 'Fascist';

/** Dev only: the Assembly Register for each kind of enactment, at desktop or phone width. */
export function RegisterGallery() {
  const [run, setRun] = useState(0);
  const [width, setWidth] = useState<keyof typeof WIDTHS>('desktop');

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
      {REGISTERS.map(({ game, moment }) => (
        <figure
          key={`${moment.at}-${moment.policy}-${moment.chaos}`}
          className={cn('flex flex-col gap-2 self-center', WIDTHS[width])}
        >
          <figcaption className="text-xs text-paper-muted">{titleOf(moment)}</figcaption>
          <div className="flex justify-center rounded-card bg-ink-950 py-6 @container">
            <Register key={run} game={game} moment={moment} />
          </div>
        </figure>
      ))}
    </Section>
  );
}
