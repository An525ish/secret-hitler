import { Layers } from 'lucide-react';
import type { BoardView } from '@secret-hitler/core';
import { ElectionTracker, Track } from '@/shared/components/ui';

export function BoardSummary({ board }: { board: BoardView }) {
  return (
    <section aria-label="Board" className="flex flex-col gap-2">
      <Track party="liberal" enacted={board.liberal} compact />
      <Track
        party="fascist"
        enacted={board.fascist}
        powers={board.powers}
        vetoUnlocked={board.vetoUnlocked}
        compact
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
