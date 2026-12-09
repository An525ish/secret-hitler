'use client';

import { useEffect, useState } from 'react';
import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { Dialog } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { playerRecord } from '../../utils/playerRecord';
import { recordCards, recordHeader } from '../../utils/recordCards';
import { RecordHeader } from './RecordHeader';
import { RecordRound } from './RecordRound';

type Props = {
  game: PlayerView;
  playerId: PlayerId;
  /** The room's seats, for the portrait and the away mark. */
  roster: readonly LobbySeat[];
  onClose: () => void;
};

/** A bottom sheet on phones; from 40rem a centred dossier, the head beside the rounds. */
const SHEET = cn(
  'record-sheet overflow-hidden flex-col open:flex backdrop:[backdrop-filter:none]',
  'w-full max-w-full max-h-[min(92dvh,44rem)] max-sm:mb-0',
  'sm:w-[min(100%-2rem,48rem)] sm:max-h-[min(88dvh,46rem)]',
);

const GRID = cn(
  'grid min-h-0 flex-1 gap-x-6 gap-y-3 px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]',
  'grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)]',
  "[grid-template-areas:'head'_'list']",
  'sm:grid-cols-[15rem_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)] sm:px-6 sm:pb-6',
  "sm:[grid-template-areas:'head_list']",
);

/** Hidden until a keyboard reaches it: then a small brass chip in the sheet's corner. */
const CLOSE = cn(
  'sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-5 focus-visible:right-4',
  'focus-visible:z-10 focus-visible:rounded-pill focus-visible:bg-brass focus-visible:px-3 focus-visible:py-1.5',
  'font-display text-xs font-bold tracking-wider text-ink-950 uppercase',
);

/**
 * A player's public record as a dossier: a lacquer sheet with the tray's brass crown, their
 * portrait and stamps on top, then the rounds, newest first, since the table opens it to see
 * what someone just did. Opens on mount; a tap outside it or Escape ends it, and the native
 * dialog hands focus back to the bench that opened it. Its one control, Close, shows only to a
 * keyboard, and is first so the dialog's opening focus lands on it.
 */
export function RecordSheet({ game, playerId, roster, onClose }: Props) {
  const [open, setOpen] = useState(true);
  // Close the native dialog first so it hands focus back, then let the parent unmount it.
  useEffect(() => {
    if (!open) onClose();
  }, [open, onClose]);

  const record = playerRecord(game, playerId);
  const head = recordHeader(game, record);
  const cards = recordCards(game, record);
  const seat = roster.find((s) => s.id === playerId);
  const close = () => setOpen(false);

  return (
    <Dialog
      bare
      open={open}
      onClose={close}
      title={`${head.name}'s record`}
      description="Public record: offices, votes, claims and powers."
      className={SHEET}
    >
      <button type="button" onClick={close} className={CLOSE}>
        Close
      </button>
      <p aria-hidden className="shrink-0 tray-title">
        <span>Public record</span>
      </p>
      <div className={GRID}>
        <RecordHeader
          head={head}
          avatar={seat?.avatar ?? 0}
          away={seat?.connected === false}
          className="[grid-area:head] sm:pt-2"
        />
        <section
          aria-label="Rounds, newest first"
          tabIndex={0}
          data-record-scroll
          className="-mx-1 min-h-0 overflow-y-auto overscroll-contain rounded-sm px-1 py-1 [grid-area:list] focus-visible:outline-1 focus-visible:outline-brass/45 sm:pt-3"
        >
          {cards.length === 0 ? (
            <p className="py-8 text-center text-paper-muted">
              No votes yet. Check back after the first election.
            </p>
          ) : (
            <ol className="relative flex flex-col gap-2.5 before:absolute before:inset-y-4 before:left-4 before:w-px before:bg-brass/25">
              {cards.map((card) => (
                <RecordRound key={card.key} card={card} />
              ))}
            </ol>
          )}
        </section>
      </div>
    </Dialog>
  );
}
