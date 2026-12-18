'use client';

import { useMemo, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import type { LobbySeat, PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { useCamera } from '../../hooks/useCamera';
import { useStageSize } from '../../hooks/useStageSize';
import type { Shot, Tier } from '../../utils/camera';
import { cueLayout } from '../../utils/cueLayout';
import { seatMap } from '../../utils/seats';
import { actorId } from '../../utils/view';
import { FloorCue } from './FloorCue';
import { SeatLayer } from './SeatLayer';
import { World } from './World';

type Props = {
  game: PlayerView;
  /** Avatar and connection per player: `room.seats`. */
  roster: readonly LobbySeat[];
  /** From `shotFor`, or hand-built (gallery). Its `grade` lights the execution vignette. */
  shot: Shot;
  /** `turnActions(game).length > 0`. */
  yourTurn: boolean;
  /** Fraction of the camera box the close-up hides, from `coverFor`. 0 turns the scrim off. */
  cover: number;
  /** The viewer's pick on the stage. Its `selected` seat also gets the ghost placard. */
  picking?: ComponentProps<typeof SeatLayer>['picking'];
  /** Opens the boards sheet: the tracks, tracker, deck and discard in the room are its triggers. */
  onBoards?: () => void;
  /** Opens your role: the sealed envelope on your desk is its trigger. */
  onRole?: () => void;
  /** Medium and wide: turn line on the carpet. Omit on phones. */
  cue?: { tier: Exclude<Tier, 'compact'>; moment?: ReactNode } | null;
  className?: string;
};

/**
 * The chamber under the camera. The room fills the stage and stays put; the world layer pans and
 * zooms inside `stage-box` (the stage clear of the HUD pills and the caption, see `GameFrame`),
 * and the benches follow it at half the zoom. Presentational: callers pick the shot and the cover.
 */
export function Stage({
  game,
  roster,
  shot,
  yourTurn,
  cover,
  picking = null,
  onBoards,
  onRole,
  cue = null,
  className,
}: Props) {
  const { ref, orientation, ...box } = useStageSize();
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
    viewport: { orientation, cover, ...box },
    yourTurn,
  });

  // Nothing to point at on your own move, while the table votes or at game over.
  const actor = actorId(game) === game.viewerId ? null : actorId(game);

  return (
    <div
      className={cn('stage-room', camera.className, className)}
      style={{ ...camera.style, '--cover': cover } as CSSProperties}
    >
      <div ref={ref} className="stage-box">
        <div className="cam-world" onTransitionEnd={camera.onTransitionEnd}>
          <div className={cn('drift-world', camera.driftClass)}>
            <World
              game={game}
              seats={seats}
              selected={picking?.selected ?? null}
              rostrumCut={camera.framing.rostrumCut}
              onBoards={onBoards}
            />
          </div>
        </div>
        <div className="cam-labels">
          <div className={cn('drift-labels', camera.driftClass)}>
            <SeatLayer
              game={game}
              seats={seats}
              roster={roster}
              picking={picking}
              cut={camera.framing.cut}
              momentPlaying={shot.fromMoment}
              onRole={onRole}
            />
          </div>
        </div>
        {cue && (
          <FloorCue
            tier={cue.tier}
            game={game}
            roster={roster}
            moment={cue.moment}
            layout={cueLayout({
              shot,
              framing: camera.framing,
              cover,
              box,
              actorAt: actor ? (seats[orientation].get(actor) ?? null) : null,
            })}
          />
        )}
        <div aria-hidden="true" data-active={cover > 0 || undefined} className="stage-scrim" />
      </div>
      <div
        aria-hidden="true"
        data-active={shot.grade === 'execution' || undefined}
        className="grade-execution"
      />
      {camera.cutKey && <div key={camera.cutKey} className="cam-dip" aria-hidden="true" />}
    </div>
  );
}
