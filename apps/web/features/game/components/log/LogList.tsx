'use client';

import { useEffect, useRef } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { logLines } from '../../utils/log';
import { cn } from '@/shared/utils/cn';

type Props = {
  game: PlayerView;
  label: string;
  className?: string;
  /** Stick to the newest entry as the game moves. Off for end-of-game replay. */
  follow?: boolean;
};

/** Scrollable public history. Same lines during the game and on the replay screen. */
export function LogList({ game, label, className, follow = false }: Props) {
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
        'min-h-0 overflow-y-auto rounded-card border border-ink-700 bg-ink-950/60',
        className,
      )}
    >
      <ol className="flex flex-col gap-2 p-3 text-sm leading-snug text-paper-muted">
        {lines.map((line, i) => (
          <li
            key={line.key}
            ref={i === lines.length - 1 ? endRef : undefined}
            className="border-b border-ink-800 pb-2 last:border-0 last:pb-0"
          >
            <span className="text-paper">{line.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
