'use client';

import { useState, type CSSProperties, type TransitionEvent } from 'react';
import type { PlayerId } from '@secret-hitler/core';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { cn } from '@/shared/utils/cn';
import { DRIFT, type Shot } from '../utils/camera';
import {
  framingFor,
  transitionFor,
  type Framing,
  type Transition,
  type Viewport,
} from '../utils/framing';
import type { Point } from '../utils/seats';

type CameraInput = {
  shot: Shot;
  seats: Map<PlayerId, Point>;
  viewport: Viewport;
  surface: 'seat' | 'table';
  /** `turnActions(game).length > 0`. Always false on the table view. */
  yourTurn: boolean;
};

/**
 * The last shot the stage rendered and how it got there. `cutKey` is the shot of the latest cut
 * (it keys the dip). `drifts` counts drifting shots so back-to-back drifts restart the keyframes.
 */
type Take = { shot: Shot; transition: Transition; cutKey: string | null; drifts: number };

const sameFrame = (a: Framing, b: Framing) => a.x === b.x && a.y === b.y && a.z === b.z;

/**
 * Frames the shot and picks the move or cut into it. Put `className` and `style` on the stage
 * root, `onTransitionEnd` on the world layer, `driftClass` on both drift wrappers, and a
 * `cam-dip` element keyed by `cutKey`. A size or cover change keeps the key, so it just snaps.
 */
export function useCamera({ shot, seats, viewport, surface, yourTurn }: CameraInput) {
  const reducedMotion = useReducedMotion();
  const [take, setTake] = useState<Take>({ shot, transition: 'none', cutKey: null, drifts: 0 });
  const framing = framingFor(shot, seats, viewport);

  if (take.shot.key !== shot.key) {
    const still = sameFrame(framingFor(take.shot, seats, viewport), framing);
    const transition = still
      ? 'none'
      : transitionFor({ prev: take.shot, next: shot, surface, yourTurn, reducedMotion });
    setTake({
      shot,
      transition,
      cutKey: transition === 'cut' ? shot.key : take.cutKey,
      drifts: take.drifts + (shot.drift ? 1 : 0),
    });
  }

  const onTransitionEnd = (e: TransitionEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    setTake((t) => (t.transition === 'none' ? t : { ...t, transition: 'none' }));
  };

  const drifting = shot.drift && !reducedMotion;
  return {
    framing,
    transition: take.transition,
    cutKey: take.cutKey,
    className: cn(
      surface === 'table' && 'cam-table',
      take.transition === 'move' && 'cam-move',
      take.transition === 'cut' && 'cam-cut',
    ),
    driftClass: drifting ? (take.drifts % 2 === 0 ? 'cam-drift' : 'cam-drift-alt') : undefined,
    style: {
      '--cam-x': framing.x,
      '--cam-y': framing.y,
      '--cam-z': framing.z,
      '--focus-x': framing.focus.x,
      '--focus-y': framing.focus.y,
      '--drift-scale': 1 + DRIFT,
    } as CSSProperties,
    onTransitionEnd,
  };
}
