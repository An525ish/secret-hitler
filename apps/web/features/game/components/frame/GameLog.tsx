'use client';

import { useCallback, useState } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { InsigniaSvg } from '@/shared/components/art';
import { Button, Dialog } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { emptyLogLine, newLogLines } from '../../utils/log';
import { LogList } from '../log/LogList';

const SHEET =
  'log-sheet record-sheet overflow-hidden flex-col open:flex backdrop:[backdrop-filter:none]';

/**
 * The log button, a medallion under the Fascist rail, and the game log panel it opens from the
 * right edge. It counts the entries that came in while the panel was closed and reads each new
 * one out (the public, redacted line) whether or not the panel is open.
 */
export function GameLog({ game }: { game: PlayerView }) {
  const total = game.log.length;
  const [open, setOpen] = useState(false);
  // Mounted from opening until it has left, so each open starts on the newest entry.
  const [mounted, setMounted] = useState(false);
  const exited = useCallback(() => setMounted(false), []);
  const [seen, setSeen] = useState(total);
  if (total < seen) setSeen(total);
  const unread = open ? 0 : Math.max(0, total - seen);
  // Everything that came in with the last view: one update can log an enactment and a reshuffle.
  const [heard, setHeard] = useState(total);
  const [spoken, setSpoken] = useState('');
  if (total !== heard) {
    setHeard(total);
    setSpoken(total > heard ? newLogLines(game, heard).join('. ') : '');
  }
  const empty = emptyLogLine(game) !== null;

  const show = () => {
    setSeen(total);
    setMounted(true);
    setOpen(true);
  };
  const close = () => {
    setSeen(total);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={unread ? `Game log, ${unread} new` : 'Game log'}
        onClick={show}
        className="size-11 hud-medal @[40rem]:size-12"
      >
        <InsigniaSvg name="log" />
        {unread > 0 && (
          <span aria-hidden className="hud-pip">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
      <Dialog
        bare
        open={open}
        onClose={close}
        onExited={exited}
        title="Game log"
        description="What happened this game, round by round."
        className={SHEET}
      >
        {mounted && (
          <>
            <p aria-hidden className="shrink-0 tray-title">
              <span>Game log</span>
            </p>
            {/* Reversed, so it opens scrolled to the newest entry. */}
            <section
              aria-label="Game log"
              tabIndex={0}
              className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain px-3 pt-1 pb-3 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-brass/45"
            >
              <div className={cn(empty ? 'my-auto' : 'mb-auto')}>
                <LogList game={game} />
              </div>
            </section>
            <div className="shrink-0 border-t border-brass/15 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Button variant="secondary" onClick={close} className="w-full">
                Close
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
