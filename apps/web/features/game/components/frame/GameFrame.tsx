'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { BoardView, Phase } from '@secret-hitler/core';
import { useStageSize } from '../../hooks/useStageSize';
import { cn } from '@/shared/utils/cn';
import { coverFor, type Tier } from '../../utils/camera';
import type { CloseUpKind } from '../../utils/closeUp';
import { PolicyRail } from './PolicyRail';

type Props = {
  /** The viewer's close-up from `closeUpFor`. Sets the cover with `phase`. */
  closeUp: CloseUpKind | null;
  phase: Phase;
  /** The replay is lowered to its title row, so the camera gets the box back. */
  replayHidden?: boolean;
  /** The score on the rails. */
  board: BoardView;
  /** Opens the boards sheet. Stable, so the rails re-render only when the board changes. */
  onBoards: () => void;
  /**
   * Fills the frame. Pass `cover` on to `Stage`, so the camera and the tray share one number;
   * `boxHeight` is the camera box's px (0 until measured).
   */
  children: (frame: { tier: Tier; cover: number; boxHeight: number }) => {
    /** Top-right: the menu button. */
    menu: ReactNode;
    /** Top-centre, in the menu's row: the turn banner. */
    banner?: ReactNode;
    /** The full-screen chamber. */
    stage: ReactNode;
    /** Rises from the caption's top edge over the stage and the rails: the close-up tray. */
    tray?: ReactNode;
    /** The commit, floating on the bottom fade. */
    caption: ReactNode;
    /** The caption's right corner, under the Fascist rail: the log button. */
    log?: ReactNode;
    /** Dialogs that need the tier (the boards sheet). */
    sheets?: ReactNode;
  };
  /** Dialogs opened from the room (role, tutorial), so they follow the game's dialog rules. */
  overlay?: ReactNode;
};

const REM = 16;

/**
 * Per tier, without the safe areas: the corner row the menu sits in, the caption under the
 * commit and the log button, the width of each policy rail and the gap between a rail and the room.
 * Compact's corner row grows from 52 px at 320 to 56 at 375, its rails from 36 px at 320 to
 * 44 px at 412 (Pixel 7); its caption is one 56 px row with 8 px over and under it, 72 throughout.
 */
const CHROME: Record<Tier, { top: string; bottom: string; rail: string; gap: string }> = {
  compact: {
    top: 'clamp(3.25rem, 1.8rem + 7.27cqw, 3.5rem)',
    bottom: '4.5rem',
    rail: 'clamp(2.25rem, 0.51rem + 8.7cqw, 2.75rem)',
    gap: '0.125rem',
  },
  medium: { top: '3.75rem', bottom: '7rem', rail: '3.5rem', gap: '0.5rem' },
  wide: { top: '3.75rem', bottom: '6rem', rail: '4.5rem', gap: '0.75rem' },
};

function tierOf(width: number): Tier {
  if (width >= 64 * REM) return 'wide';
  if (width >= 40 * REM) return 'medium';
  return 'compact';
}

/**
 * One full-screen stage with its fixed chrome over it: the two policy rails on the side edges,
 * centred between the corner row and the caption (lifted clear of a close-up, see `policy-rail`),
 * the menu button top-right, the caption fade along the bottom and the log button in its right
 * corner, under the Fascist rail's column but below the band the rails lift in, so a tray, the
 * banner and the menu never reach it. The camera frames the
 * box between the corner row, the rails and the caption (`stage-box`), whose size is fixed per
 * tier, so it never resizes between phases. Sets `--hud-top`, `--caption-h`, `--rail-l` and
 * `--rail-r` (that box's insets), `--rail-w` (a rail's width), `--stage-h` (the box's height)
 * and `--cover` (the tray's share of it: the tray is `--cover` × `--stage-h` tall, sitting on the
 * caption and spanning the full width, over the rails' lower end) with `--rail-cover`, what the
 * rails lift for.
 */
export function GameFrame({
  closeUp,
  phase,
  replayHidden = false,
  board,
  onBoards,
  children,
  overlay,
}: Props) {
  const { ref, width } = useStageSize();
  const { ref: boxRef, height: boxHeight } = useStageSize();
  const tier: Tier = tierOf(width);
  const cover = coverFor(closeUp, tier, phase, boxHeight, replayHidden);
  const { menu, banner, stage, tray, caption, log, sheets } = children({ tier, cover, boxHeight });
  const chrome = CHROME[tier];

  return (
    <div
      ref={ref}
      className="relative h-dvh overflow-hidden bg-ink-950 [container-type:size]"
      style={
        {
          '--hud-top': `calc(${chrome.top} + env(safe-area-inset-top))`,
          '--caption-h': `calc(${chrome.bottom} + env(safe-area-inset-bottom))`,
          '--rail-w': chrome.rail,
          '--rail-l': `calc(${chrome.rail} + ${chrome.gap} + env(safe-area-inset-left))`,
          '--rail-r': `calc(${chrome.rail} + ${chrome.gap} + env(safe-area-inset-right))`,
          '--stage-h': 'calc(100cqh - var(--hud-top) - var(--caption-h))',
          '--cover': cover,
          // Wide trays are narrower than the room, so they never reach the rails.
          '--rail-cover': tier === 'wide' ? 0 : cover,
        } as CSSProperties
      }
    >
      <main id="main" className="absolute inset-0">
        {stage}
        <div className="pointer-events-none absolute inset-x-0 top-(--hud-top) bottom-(--caption-h) z-5 flex items-center justify-between">
          <PolicyRail party="liberal" board={board} onBoards={onBoards} />
          <PolicyRail party="fascist" board={board} onBoards={onBoards} />
        </div>
        {/* Clips the tray as it rises, so it comes up out of the caption's top edge. */}
        <div
          ref={boxRef}
          className="pointer-events-none absolute inset-x-0 top-(--hud-top) bottom-(--caption-h) z-10 [contain:layout_paint] *:pointer-events-auto"
        >
          {tray}
        </div>
      </main>
      <div className="absolute inset-x-0 bottom-0 z-20 h-(--caption-h) pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] caption-fade [contain:layout]">
        {caption}
      </div>
      {log && (
        <div
          className={cn(
            'pointer-events-none absolute right-[env(safe-area-inset-right)] bottom-[env(safe-area-inset-bottom)] z-25 flex h-[calc(var(--caption-h)-env(safe-area-inset-bottom))] w-[max(var(--rail-w),3.25rem)] justify-center *:pointer-events-auto',
            tier === 'medium' ? 'items-start pt-4' : 'items-center',
          )}
        >
          {log}
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-(--hud-top) items-center justify-end pt-[env(safe-area-inset-top)] pr-[max(var(--hud-pad),env(safe-area-inset-right))] [--hud-pad:0.5rem] *:pointer-events-auto @[40rem]:[--hud-pad:1rem]">
        {banner}
        {menu}
      </div>
      {sheets}
      {overlay}
    </div>
  );
}
