'use client';

import { useMemo, type ComponentProps, type CSSProperties } from 'react';
import type { LobbySeat, PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { useCamera } from '../../hooks/useCamera';
import { useStageSize } from '../../hooks/useStageSize';
import type { Shot } from '../../utils/camera';
import type { TransitionInput } from '../../utils/framing';
import { seatMap } from '../../utils/seats';
import { SeatLayer } from './SeatLayer';
import { World } from './World';

type Props = {
  game: PlayerView;
  /** Avatar and connection per player: `room.seats` or `table.seats`. */
  roster: readonly LobbySeat[];
  /** From `shotFor`, or hand-built (gallery). Its `grade` lights the execution vignette. */
  shot: Shot;
  surface: TransitionInput['surface'];
  /** `turnActions(game).length > 0`. Always false on the table view. */
  yourTurn: boolean;
  /** Fraction of the stage height the close-up hides, from `coverFor`. 0 turns the scrim off. */
  cover: number;
  /** The viewer's pick on the stage. Its `selected` seat also gets the ghost placard. */
  picking?: ComponentProps<typeof SeatLayer>['picking'];
  className?: string;
};

/**
 * The table under the camera. The room stays put; the world layer pans and zooms, and the seat
 * labels follow it at half the zoom. Presentational: callers pick the shot and the cover.
 */
export function Stage({
  game,
  roster,
  shot,
  surface,
  yourTurn,
  cover,
  picking = null,
  className,
}: Props) {
  const { ref, orientation } = useStageSize();
  const seats = useMemo(
    () => ({
      portrait: seatMap(game.players, game.viewerId, 'portrait'),
      landscape: seatMap(game.players, game.viewerId, 'landscape'),
    }),
    [game.players, game.viewerId],
  );
  const camera = useCamera({
    shot,
    seats: seats[orientation],
    viewport: { orientation, cover },
    surface,
    yourTurn,
  });

  return (
    <div
      ref={ref}
      className={cn('stage-room', camera.className, className)}
      style={{ ...camera.style, '--cover': cover } as CSSProperties}
    >
      <div className="cam-world" onTransitionEnd={camera.onTransitionEnd}>
        <div className={cn('drift-world', camera.driftClass)}>
          <World game={game} seats={seats} selected={picking?.selected ?? null} />
        </div>
      </div>
      <div className="cam-labels">
        <div className={cn('drift-labels', camera.driftClass)}>
          <SeatLayer game={game} seats={seats} roster={roster} picking={picking} />
        </div>
      </div>
      <div
        aria-hidden="true"
        data-active={shot.grade === 'execution' || undefined}
        className="grade-execution"
      />
      <div aria-hidden="true" data-active={cover > 0 || undefined} className="stage-scrim" />
      {camera.cutKey && <div key={camera.cutKey} className="cam-dip" aria-hidden="true" />}
    </div>
  );
}
