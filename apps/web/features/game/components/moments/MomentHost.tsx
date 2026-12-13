'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { LobbySeat, PlayerView } from '@secret-hitler/core';
import { closeSheets } from '@/shared/components/ui';
import type { useMomentQueue } from '../../hooks/useMomentQueue';
import type { Tier } from '../../utils/camera';
import { MomentPoster } from './MomentPoster';

type Props = {
  game: PlayerView;
  tier: Tier;
  roster: readonly LobbySeat[];
  queue: ReturnType<typeof useMomentQueue>;
};

/**
 * Draws the current full-cover moment over the whole screen. Caption moments are the turn
 * banner's job. Portalled to `body`, so it can sit inside `GameFrame` (where `tier` is known)
 * without being trapped under the bars' stacking contexts. A moment only starts after mount,
 * so `document` always exists here. An open sheet sits in the top layer, above any portal, so
 * the moment closes it first.
 */
export function MomentHost({ game, tier, roster, queue: { current, cover, skip } }: Props) {
  const full = current !== null && cover === 'full';
  const at = current?.at;

  useEffect(() => {
    if (full) closeSheets();
  }, [full, at]);

  if (!full) return null;
  return createPortal(
    <MomentPoster
      key={current.at}
      moment={current}
      game={game}
      tier={tier}
      roster={roster}
      onDone={skip}
    />,
    document.body,
  );
}
