'use client';

import { useEffect, useState } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { cue } from '../../utils/cue';
import { MOMENT_MS, momentsSince } from '../../utils/moments';
import { MomentBody } from './MomentBody';

/**
 * Plays vote reveals, enactments, executions and wins from the server's log, one at a time.
 * Only entries that arrive while mounted play: a refresh never replays history.
 * Tap anywhere (or Escape) to skip. Used on phones and the table view alike.
 */
export function BigMoments({ game }: { game: PlayerView }) {
  const [seen, setSeen] = useState(game.log.length);
  const current = momentsSince(game.log, seen)[0] ?? null;
  const at = current?.at;
  const kind = current?.kind;

  useEffect(() => {
    if (at === undefined || kind === undefined) return;
    cue(kind);
    const done = () => setSeen(at + 1);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && done();
    const timer = setTimeout(done, MOMENT_MS[kind]);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [at, kind]);

  if (!current) return null;

  const skip = () => setSeen(current.at + 1);

  // Tapping anywhere skips (pointer path); the Skip button and Escape are the keyboard path.
  return (
    <div
      key={current.at}
      onClick={skip}
      className={cn(
        '@container fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 p-6 pt-safe pb-safe',
        'bg-ink-950/90 text-paper backdrop-blur-sm transition-opacity duration-200 starting:opacity-0',
      )}
    >
      <div aria-live="polite" className="flex w-full flex-col items-center gap-6">
        <MomentBody moment={current} game={game} />
      </div>
      <button
        type="button"
        onClick={skip}
        className="min-h-11 rounded-pill px-5 text-sm text-paper-muted hover:text-paper"
      >
        Skip
      </button>
    </div>
  );
}
