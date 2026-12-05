import type { PlayerId } from '@secret-hitler/core';
import { Z, type Shot } from './camera.ts';
import { PILES, TABLE_RECT, toward, type Orientation, type Point } from './seats.ts';

/** Share of the table's width and height that always stays in the visible stage. */
const TABLE_KEEP = 0.25;

/** Room kept around a framed pair, in stage percent, split over both sides. */
const PAIR_MARGIN = 28;

/** `cover` is the fraction of the stage height a close-up hides (0 when none). */
export type Viewport = { orientation: Orientation; cover: number };

/**
 * Translate in percent of the stage, applied after scaling by `z` about the stage centre.
 * `focus` is the framed point in stage percent before the camera, for the drift's origin.
 */
export type Framing = { x: number; y: number; z: number; focus: Point };

export type Transition = 'none' | 'move' | 'cut';

export type TransitionInput = {
  prev: Shot | null;
  next: Shot;
  surface: 'seat' | 'table';
  /** The viewer has a turn move: `turnActions(game).length > 0`. Claims alone don't count. */
  yourTurn: boolean;
  reducedMotion: boolean;
};

type Aim = { focus: Point; zoom: number };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const wideAim = (o: Orientation): Aim => ({ focus: PILES[o].lamp, zoom: Z.wide });

/** Both seats with a margin, zoomed out to fit above the close-up, as far as the crane. */
function pairAim(a: Point, b: Point, cover: number): Aim {
  const w = Math.abs(a.x - b.x);
  const h = Math.abs(a.y - b.y);
  const visible = 100 * (1 - cover);
  const fit = Math.min(Z.pairMax, 100 / (w + PAIR_MARGIN), visible / (h + PAIR_MARGIN));
  return { focus: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, zoom: Math.max(Z.crane, fit) };
}

/** What to look at and how close. `null` when a seat is not on the table. */
function aim(
  { target, zoom }: Shot,
  seats: Map<PlayerId, Point>,
  { orientation, cover }: Viewport,
): Aim | null {
  switch (target.kind) {
    case 'wide':
    case 'crane':
      return { focus: PILES[orientation].lamp, zoom };
    case 'deck':
      return { focus: PILES[orientation].deck, zoom };
    case 'seat': {
      const p = seats.get(target.id);
      return p ? { focus: toward(p, 0.2), zoom } : null;
    }
    case 'pair': {
      const a = seats.get(target.a);
      const b = seats.get(target.b);
      return a && b ? pairAim(a, b, cover) : null;
    }
    default: {
      const unreachable: never = target;
      return unreachable;
    }
  }
}

/**
 * Pan on one axis so the focus lands on `mark`, stopping where only TABLE_KEEP of the table
 * (or the whole visible span, if that is shorter) would still show inside `[0, visible]`.
 */
function pan(f: number, mark: number, visible: number, [start, end]: [number, number], z: number) {
  const near = 50 + z * (start - 50);
  const far = 50 + z * (end - 50);
  const keep = Math.min(TABLE_KEEP * (far - near), visible);
  return clamp(mark - 50 - z * (f - 50), keep - far, visible - keep - near);
}

/**
 * The camera transform for a shot. The room never moves, only the table, so the focus lands in
 * the middle of the stage left visible above the close-up unless the table would leave the stage.
 */
export function framingFor(shot: Shot, seats: Map<PlayerId, Point>, viewport: Viewport): Framing {
  const { focus, zoom } = aim(shot, seats, viewport) ?? wideAim(viewport.orientation);
  const z = clamp(zoom, Z.crane, Z.max);
  const table = TABLE_RECT[viewport.orientation];
  const visible = 100 * (1 - viewport.cover);
  return {
    x: pan(focus.x, 50, 100, table.x, z),
    y: pan(focus.y, visible / 2, visible, table.y, z),
    z,
    focus,
  };
}

/**
 * How the camera gets to the next shot. Same shot (first paint, reconnect, resize): no swoop.
 * The table always moves. A seat moves on its turn and in or out of moments, and cuts otherwise.
 */
export function transitionFor({
  prev,
  next,
  surface,
  yourTurn,
  reducedMotion,
}: TransitionInput): Transition {
  if (prev === null || prev.key === next.key) return 'none';
  if (reducedMotion) return 'cut';
  switch (surface) {
    case 'table':
      return 'move';
    case 'seat': {
      const big = next.fromMoment || prev.fromMoment || next.target.kind === 'crane';
      return yourTurn || big ? 'move' : 'cut';
    }
    default: {
      const unreachable: never = surface;
      return unreachable;
    }
  }
}
