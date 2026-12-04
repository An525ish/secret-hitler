import { Layers } from 'lucide-react';
import type { BoardView } from '@secret-hitler/core';
import { ElectionTracker, Track } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

type Props = {
  board: BoardView;
  /** Square slots for phones; full card-shaped slots on the big screen. */
  compact?: boolean;
  className?: string;
};

export function BoardSummary({ board, compact = true, className }: Props) {
  return (
    <section aria-label="Board" className={cn('flex flex-col gap-2', className)}>
      <Track party="liberal" enacted={board.liberal} compact={compact} />
      <Track
        party="fascist"
        enacted={board.fascist}
        powers={board.powers}
        vetoUnlocked={board.vetoUnlocked}
        compact={compact}
      />
      <div className="flex items-center justify-between px-1">
        <ElectionTracker count={board.electionTracker} />
        <p className="flex items-center gap-1.5 text-badge text-paper-muted">
          <Layers aria-hidden className="size-4" />
          <span>
            Deck {board.drawCount} · Discard {board.discardCount}
          </span>
        </p>
      </div>
    </section>
  );
}
