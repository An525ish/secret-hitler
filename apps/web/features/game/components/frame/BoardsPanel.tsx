'use client';

import { useCallback, useImperativeHandle, useState, type Ref } from 'react';
import type { BoardView } from '@secret-hitler/core';
import { Button, Dialog } from '@/shared/components/ui';
import type { Opener } from '../../types';
import type { Tier } from '../../utils/camera';
import { BoardSummary } from '../board/BoardSummary';

type Props = {
  board: BoardView;
  tier: Tier;
  /** Lets the rails and the room's tracker, deck and discard open the sheet. */
  ref?: Ref<Opener>;
};

const piles = (board: BoardView) =>
  `Deck: ${board.drawCount} cards. Discard: ${board.discardCount}.`;

/**
 * The boards sheet: both tracks with every power, the election tracker and the pile counts.
 * Keeps its open state to itself, so opening it never re-renders the room.
 */
export function BoardsPanel({ board, tier, ref }: Props) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const exited = useCallback(() => setMounted(false), []);
  useImperativeHandle(
    ref,
    () => ({
      open: () => {
        setMounted(true);
        setOpen(true);
      },
    }),
    [],
  );

  return (
    <Dialog
      open={open}
      onClose={close}
      onExited={exited}
      title="Board"
      description={piles(board)}
      className="w-[min(100%-1rem,34rem)] p-5"
    >
      {/* Mounted from opening until it has left: showing a hidden board would replay every stamp. */}
      {mounted && (
        <div className="flex flex-col gap-4">
          <BoardSummary board={board} compact={tier !== 'wide'} />
          <Button variant="secondary" onClick={close}>
            Back to the game
          </Button>
        </div>
      )}
    </Dialog>
  );
}
