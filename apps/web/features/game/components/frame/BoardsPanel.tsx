'use client';

import { useEffect, useRef, type RefObject } from 'react';
import type { BoardView } from '@secret-hitler/core';
import { BoardSummary } from '../board/BoardSummary';

type Props = {
  id: string;
  board: BoardView;
  open: boolean;
  /** The toggle. A tap on it is not an outside tap, so the toggle's own click decides. */
  anchorRef: RefObject<HTMLElement | null>;
  /** `true` when Escape closed it, so the caller can hand focus back to the toggle. */
  onClose: (restoreFocus: boolean) => void;
};

export const pileCounts = (board: BoardView) =>
  `Deck ${board.drawCount} · Discard ${board.discardCount}`;

/**
 * The full board, dropped from under the top bar over the stage. A non-modal disclosure: focus
 * stays put, and Escape or a tap anywhere outside closes it. Positioned against the top bar.
 */
export function BoardsPanel({ id, board, open, anchorRef, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node)) return;
      if (panelRef.current?.contains(e.target) || anchorRef.current?.contains(e.target)) return;
      onClose(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(true);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, anchorRef, onClose]);

  return (
    // Clips the panel while it slides out from under the bar; the bottom padding keeps its shadow.
    <div className="pointer-events-none absolute inset-x-0 top-full overflow-hidden pb-4">
      <div
        ref={panelRef}
        id={id}
        hidden={!open}
        className="pointer-events-auto max-h-[var(--stage-h,20rem)] overflow-y-auto overscroll-contain border-b border-ink-700 bg-ink-900 px-3 py-3 shadow-card transition-[translate] duration-250 ease-spring starting:-translate-y-full @[40rem]:px-6"
      >
        <div className="mx-auto flex max-w-lg flex-col gap-3">
          <BoardSummary board={board} />
          <p className="text-badge text-paper-muted">{pileCounts(board)}</p>
        </div>
      </div>
    </div>
  );
}
