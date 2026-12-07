import type { Shot, ShotTarget } from '../../features/game/utils/camera.ts';
import {
  CENTER,
  PILES,
  seatMap,
  toward,
  type Orientation,
  type Point,
} from '../../features/game/utils/seats.ts';
import { newGame, view } from './views.ts';

export const shotOf = (target: ShotTarget, zoom: number, extra: Partial<Shot> = {}): Shot => ({
  key: 'k',
  target,
  zoom,
  drift: false,
  grade: 'none',
  fromMoment: false,
  keep: [],
  ...extra,
});

/** Benches for `n` real players, with player 'a' (the viewer) on the front bench. */
export const tableOf = (n: number, o: Orientation) =>
  seatMap(view(newGame(n), 'a').players, 'a', o);

/** The spec's focus point, worked out independently of the module. */
export function focusOf(target: ShotTarget, seats: Map<string, Point>, o: Orientation): Point {
  if (target.kind === 'deck') return PILES[o].deck;
  if (target.kind === 'seat') return toward(seats.get(target.id)!, 0.2);
  if (target.kind === 'pair') {
    const a = seats.get(target.a)!;
    const b = seats.get(target.b)!;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  return CENTER;
}
