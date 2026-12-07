'use client';

import { useEffect, useRef } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { logLines } from '../../utils/log';
import { cn } from '@/shared/utils/cn';
import { ClaimSlip } from './ClaimSlip';

type Props = {
  game: PlayerView;
  label: string;
  className?: string;
  /** Stick to the newest entry as the game moves. Off for end-of-game replay. */
  follow?: boolean;
  /** No paper and no padding of its own: the caption's one-line ticker. */
  bare?: boolean;
};

/** Scrollable public history. Claims read as slips; every other entry as a line. */
export function LogList({ game, label, className, follow = false, bare = false }: Props) {
  const lines = logLines(game);
  const endRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!follow) return;
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [follow, lines.length]);

  return (
    <section
      aria-label={label}
      className={cn(
        'min-h-0 overflow-y-auto font-typewriter',
        !bare && 'surface-paper rounded-sm',
        className,
      )}
    >
      <ol className={cn('flex flex-col gap-1.5 text-sm leading-snug', bare ? 'px-0.5' : 'p-3')}>
        {lines.map((line, i) => (
          <li
            key={line.key}
            ref={i === lines.length - 1 ? endRef : undefined}
            className={cn(
              'border-l-4 py-0.5 pl-2',
              line.tone === 'liberal' && 'border-liberal-deep bg-liberal/15',
              line.tone === 'fascist' && 'border-fascist bg-fascist/15',
              !line.tone && 'border-ink-950/15',
            )}
          >
            {line.claim ? <ClaimSlip slip={line.claim} /> : line.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
