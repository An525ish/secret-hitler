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
      <div className="flex justify-center">
        <ElectionTracker count={board.electionTracker} />
      </div>
    </section>
  );
}
