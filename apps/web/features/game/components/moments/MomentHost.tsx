'use client';

import { createPortal } from 'react-dom';
import type { PlayerView } from '@secret-hitler/core';
import type { useMomentQueue } from '../../hooks/useMomentQueue';
import type { Tier } from '../../utils/camera';
import { MomentPoster } from './MomentPoster';

type Props = {
  game: PlayerView;
  tier: Tier;
  queue: ReturnType<typeof useMomentQueue>;
};

/**
 * Draws the current full-cover moment over the whole screen. Caption moments are the turn
 * banner's job. Portalled to `body`, so it can sit inside `GameFrame` (where `tier` is known)
 * without being trapped under the bars' stacking contexts. A moment only starts after mount,
 * so `document` always exists here.
 */
export function MomentHost({ game, tier, queue: { current, cover, skip } }: Props) {
  if (!current || cover !== 'full') return null;
  return createPortal(
    <MomentPoster key={current.at} moment={current} game={game} tier={tier} onDone={skip} />,
    document.body,
  );
}
