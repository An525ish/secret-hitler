'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { Phase } from '@secret-hitler/core';
import { useStageSize } from '../../hooks/useStageSize';
import { coverFor, type Tier } from '../../utils/camera';
import type { CloseUpKind } from '../../utils/closeUp';

type Props = {
  /** The table route: always the `table` tier. Otherwise the tier follows the frame's width. */
  table?: boolean;
  /** The viewer's close-up from `closeUpFor`, `null` on the table. Sets the cover with `phase`. */
  closeUp: CloseUpKind | null;
  phase: Phase;
  /** Fills the rows. Pass `cover` on to `Stage`, so the stage and the tray share one number. */
  children: (frame: { tier: Tier; cover: number }) => {
    top: ReactNode;
    stage: ReactNode;
    /** Layered over the bottom of the stage: the close-up tray, or the TV's replay band. */
    tray?: ReactNode;
    bottom: ReactNode;
  };
};

const REM = 16;

/** Bar heights without the safe areas. Compact grows from 52 / 134 px at 320 to 56 / 146 at 375. */
const BARS: Record<Tier, { top: string; bottom: string }> = {
  compact: {
    top: 'clamp(3.25rem, 1.8rem + 7.27cqw, 3.5rem)',
    bottom: 'clamp(8.375rem, 4rem + 21.82cqw, 9.125rem)',
  },
  medium: { top: '4.5rem', bottom: '9.75rem' },
  wide: { top: '8.5rem', bottom: '7rem' },
  table: { top: 'clamp(11rem, 20cqh, 14rem)', bottom: 'clamp(8.75rem, 15.5cqh, 11rem)' },
};

function tierOf(width: number): Tier {
  if (width >= 64 * REM) return 'wide';
  if (width >= 40 * REM) return 'medium';
  return 'compact';
}

/**
 * The letterbox: top bar, stage, bottom bar. Bar heights are fixed per tier, so the stage never
 * resizes between phases. Sets `--cover` (the tray's share of the stage, for the tray's height)
 * and `--stage-h` (the stage row's height, for drawers and panels that open over it).
 */
export function GameFrame({ table = false, closeUp, phase, children }: Props) {
  const { ref, width } = useStageSize();
  const tier: Tier = table ? 'table' : tierOf(width);
  const cover = coverFor(closeUp, tier, phase);
  const { top, stage, tray, bottom } = children({ tier, cover });
  const bars = BARS[tier];

  return (
    <div ref={ref} className="h-dvh overflow-hidden bg-ink-950 [container-type:size]">
      <div
        className="grid h-full grid-rows-[var(--bar-top)_minmax(0,1fr)_var(--bar-bottom)]"
        style={
          {
            '--bar-top': `calc(${bars.top} + env(safe-area-inset-top))`,
            '--bar-bottom': `calc(${bars.bottom} + env(safe-area-inset-bottom))`,
            '--stage-h': 'calc(100cqh - var(--bar-top) - var(--bar-bottom))',
            '--cover': cover,
          } as CSSProperties
        }
      >
        <div className="relative z-20 min-h-0 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
          {top}
        </div>
        <main id="main" className="relative z-0 flex min-h-0 flex-col">
          {stage}
          {tray}
        </main>
        <div className="relative z-10 min-h-0 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
          {bottom}
        </div>
      </div>
    </div>
  );
}
