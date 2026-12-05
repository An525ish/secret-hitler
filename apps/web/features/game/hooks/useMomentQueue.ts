'use client';

import { useEffect, useState } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { cue } from '../utils/cue';
import {
  MOMENT_MS,
  MOMENT_STAGE,
  momentsSince,
  type Moment,
  type MomentStage,
} from '../utils/moments';

/**
 * Vote reveals, enactments, executions and wins from the server's log, one at a time. Only
 * entries that arrive while mounted play: a refresh never replays history. Each one cues once,
 * ends on its own after `MOMENT_MS`, and Escape or `skip` ends it early. `cover` says where it
 * draws: `full` in `MomentHost`, `caption` in the bottom bar's caption row.
 */
export function useMomentQueue(game: PlayerView): {
  current: Moment | null;
  cover: MomentStage['cover'] | null;
  skip: () => void;
} {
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

  return {
    current,
    cover: current ? MOMENT_STAGE[current.kind].cover : null,
    skip: () => {
      if (at !== undefined) setSeen(at + 1);
    },
  };
}
