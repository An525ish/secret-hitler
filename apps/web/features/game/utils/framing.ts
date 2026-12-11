import { MAX_PLAYERS, MIN_PLAYERS, type PlayerId } from '@secret-hitler/core';
import { benchExtent } from './benchBox.ts';
import { DRIFT, Z, type Shot } from './camera.ts';
import {
  apartZoom,
  crosses,
  crossing,
  fitZoom,
  itemsAt,
  overlap,
  keptSpan,
  loose,
  place,
  rectAt,
  wholeCount,
  type Bench,
  type Edges,
  type Scene,
} from './fitting.ts';
import {
  CENTER,
  PILES,
  rostrumBox,
  seatGap,
  toward,
  type Orientation,
  type Point,
} from './seats.ts';

export { labelScale, type Bench } from './fitting.ts';

/**
 * The camera's box (`stage-box`): the stage between the corner row, the policy rails and the
 * caption, `width` × `height` px. `cover` is the fraction of its height a close-up hides (0 when
 * none). `above` is the px of stage over the box (the corner row), `left` and `right` the px
 * beside it (under the rails), out to the screen's edges. `badges`: the benches wear their role
 * badges (game over).
 */
export type Viewport = {
  orientation: Orientation;
  cover: number;
  width: number;
  height: number;
  above?: number;
  left?: number;
  right?: number;
  badges?: boolean;
};

/**
 * Translate in percent of the box, applied after scaling by `z` about the box centre.
 * `focus` is the framed point in stage percent before the camera, for the drift's origin.
 * `cut`: benches a close shot fades out, since no pan at a readable zoom takes them wholly out.
 * `rostrumCut`: the same for the rostrum, in a shot that doesn't frame it.
 */
export type Framing = {
  x: number;
  y: number;
  z: number;
  focus: Point;
  cut?: readonly PlayerId[];
  rostrumCut?: boolean;
};

export type Transition = 'none' | 'move' | 'cut';

export type TransitionInput = {
  prev: Shot | null;
  next: Shot;
  /** The viewer has a turn move: `turnActions(game).length > 0`. Claims alone don't count. */
  yourTurn: boolean;
  reducedMotion: boolean;
};

/** Room kept around a framed pair, in stage percent, split over both sides. */
const PAIR_MARGIN = 28;

/**
 * The highest stage point the corner row may show: past it the floor fogs toward its horizon
 * (`floor-plane` in `assembly-stage.css`).
 */
export const FOG_TOP = -55;

const EPSILON = 1e-9;

/** Zoom steps tried, outward when no pan keeps every bench clear, inward to clear the fog. */
const STEP = 0.04;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** What to look at, how close, and whether every bench must show whole (`all`). */
type Aim = { focus: Point; zoom: number; all: boolean };

const WIDE_AIM: Aim = { focus: CENTER, zoom: Z.wide, all: true };

/** Both seats with a margin, zoomed out to fit above the close-up. */
function pairAim(a: Point, b: Point, cover: number): Aim {
  const w = Math.abs(a.x - b.x);
  const h = Math.abs(a.y - b.y);
  const visible = 100 * (1 - cover);
  const fit = Math.min(Z.pairMax, 100 / (w + PAIR_MARGIN), visible / (h + PAIR_MARGIN));
  return { focus: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, zoom: fit, all: false };
}

/** `null` when a seat is not on the floor. */
function aim({ target, zoom }: Shot, seats: Map<PlayerId, Point>, viewport: Viewport): Aim | null {
  switch (target.kind) {
    case 'wide':
    case 'crane':
      return { focus: CENTER, zoom, all: true };
    case 'deck':
      return { focus: PILES[viewport.orientation].deck, zoom, all: false };
    case 'seat': {
      const p = seats.get(target.id);
      return p ? { focus: toward(p, 0.2), zoom, all: false } : null;
    }
    case 'pair': {
      const a = seats.get(target.a);
      const b = seats.get(target.b);
      return a && b ? pairAim(a, b, viewport.cover) : null;
    }
    default: {
      const unreachable: never = target;
      return unreachable;
    }
  }
}

/** The box in px; a typical phone's until it is first measured. */
const sized = ({ width, height }: Viewport) =>
  width > 0 && height > 0 ? { width, height } : { width: 320, height: 640 };

const gaps = new Map<string, number>();
function gapOf(n: number, o: Orientation) {
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) return 15;
  const key = `${n}${o}`;
  if (!gaps.has(key)) gaps.set(key, seatGap(n, o));
  return gaps.get(key)!;
}

/** Every bench on the floor; the first seat is the viewer's, the big one. */
export function benchesOf(seats: Map<PlayerId, Point>, viewport: Viewport): Bench[] {
  const { orientation } = viewport;
  const { width, height } = sized(viewport);
  const gap = gapOf(seats.size, orientation);
  return [...seats].map(([id, at], i) => {
    const reach = benchExtent(orientation, { width, height }, gap, {
      y: at.y,
      you: i === 0,
      badge: viewport.badges === true,
    });
    return {
      id,
      at,
      left: (reach.left / width) * 100,
      right: (reach.right / width) * 100,
      top: (reach.top / height) * 100,
      bottom: (reach.bottom / height) * 100,
    };
  });
}

/**
 * The camera transform for a shot. The room never moves, only the world. A wide shot, a crane,
 * a bystander's drift and game over frame every bench whole above the close-up (the wide shot
 * the rostrum too), as close as `zoom` allows. A close shot lands its focus mid-box above the
 * close-up, keeps the benches in `keep` whole and every other bench wholly in or wholly out of
 * the box. It never pulls out past the wide shot's zoom with no close-up, nor so far that two
 * kept benches touch: when `keep` can't fit above the close-up there, it lets kept benches go
 * from the front (yours first, so a vote keeps the President and nominee over you). When no pan
 * at that zoom takes every other bench wholly in or out, the ones across an edge fade (`cut`):
 * on a phone the corner row is taller than the gap between rows. The rostrum follows the same
 * rule: whole in a wide shot, else wholly in, wholly out or faded, and faded under a bench (game
 * over pulls out so far the benches outgrow the gaps round it). The corner
 * row never shows fog: when the box is too short for that and the shot, the camera pushes in
 * and benches that can't show whole leave the shot.
 */
export function framingFor(shot: Shot, seats: Map<PlayerId, Point>, viewport: Viewport): Framing {
  const aimed = aim(shot, seats, viewport) ?? WIDE_AIM;
  const { focus, zoom, all } = shot.drift ? { ...WIDE_AIM, zoom: shot.zoom } : aimed;
  const visible = 100 * (1 - viewport.cover);
  const bounds = rostrumBox(viewport.orientation, viewport.width, viewport.height);
  const scene: Scene = {
    benches: benchesOf(seats, viewport),
    keep: all ? 'all' : new Set(shot.keep),
    rostrum: all && shot.target.kind !== 'crane' ? bounds : null,
    origin: aimed.focus,
    growths: shot.drift ? [1, 1 + DRIFT] : [1],
  };
  const box = sized(viewport);
  const edges: Edges = {
    visible,
    top: (-(viewport.above ?? 0) / box.height) * 100,
    left: (-(viewport.left ?? 0) / box.width) * 100,
    right: 100 + ((viewport.right ?? 0) / box.width) * 100,
  };
  const fog = (z: number) => edges.top - 50 + z * (50 - FOG_TOP);
  const result = (p: Point, z: number): Framing => ({ x: p.x, y: p.y, z, focus: aimed.focus });
  const covered = (z: number) => {
    const r = rectAt(bounds, scene, z, false);
    return itemsAt({ ...scene, rostrum: null }, z).some(
      (b) => b.x[0] < r.x[1] && r.x[0] < b.x[1] && b.y[0] < r.y[1] && r.y[0] < b.y[1],
    );
  };
  const finish = (f: Framing): Framing =>
    crosses(rectAt(bounds, scene, f.z, false), f, edges) || (all && covered(f.z))
      ? { ...f, rostrumCut: true }
      : f;

  type Aimer = (items: ReturnType<typeof itemsAt>, z: number) => Point;
  /**
   * Keep the chamber's midline on the screen's midline (the lamp, carpet and your bench stay put
   * for 5 or 10 players alike). Only the height centres on the benches: an odd arm must not
   * drag the whole table sideways.
   */
  const centred: Aimer = (items) => {
    const span = keptSpan(items)!;
    return { x: 0, y: visible / 2 - (span.y[0] + span.y[1]) / 2 };
  };
  const ideal: Aimer = (_, z) => ({
    x: -z * (focus.x - 50),
    y: visible / 2 - 50 - z * (focus.y - 50),
  });
  const pushIn = (s: Scene, from: number, target: Aimer) => {
    let best: { framing: Framing; count: number } | null = null;
    for (const keep of ['kept', 'viewer', 'none'] as const) {
      for (let step = from; step < Z.max + STEP; step += STEP) {
        const z = Math.min(step, Z.max);
        const items = itemsAt(s, z);
        const placed = place(
          keep === 'kept' ? items : loose(items, keep === 'viewer'),
          edges,
          target(items, z),
          fog(z),
        );
        if (placed && keep !== 'none') return result(placed, z);
        const count = placed ? wholeCount(items, placed, visible) : -1;
        if (placed && count > (best?.count ?? -1)) best = { framing: result(placed, z), count };
      }
    }
    return best?.framing ?? result(target(itemsAt(s, from), from), from);
  };

  const everyone: Scene = { ...scene, keep: 'all' };
  const whole = (z: number) => {
    const items = itemsAt(everyone, z);
    const placed = place(items, edges, centred(items, z), fog(z));
    return placed ? result(placed, z) : null;
  };
  const most = Math.min(zoom, Z.max);
  const wholeZoom = clamp(fitZoom(everyone, visible, most), Z.fit, Z.max);
  if (all) return finish(whole(wholeZoom) ?? pushIn(everyone, wholeZoom, centred));

  const floor = fitZoom({ ...everyone, rostrum: bounds, growths: [1] }, 100, Z.wide);
  const settle = (s: Scene, low: number, first: number, fade: boolean): Framing | null => {
    for (let step = first; ; step -= STEP) {
      const z = Math.max(step, low);
      const items = itemsAt(s, z);
      const placed = place(fade ? items.filter((i) => i.kept) : items, edges, ideal([], z), fog(z));
      if (placed) {
        const held = items.filter((i) => i.kept);
        const dropped = items.flatMap((item, i) =>
          !item.kept && shot.keep.includes(s.benches[i]!.id) && held.some((k) => overlap(item, k))
            ? [i]
            : [],
        );
        const cut = [...crossing(items, placed, edges), ...dropped].map((i) => s.benches[i]!.id);
        return cut.length ? { ...result(placed, z), cut: [...new Set(cut)] } : result(placed, z);
      }
      if (z <= low + EPSILON) return null;
    }
  };
  const tails = shot.keep.length ? shot.keep.map((_, i) => shot.keep.slice(i)) : [[]];
  for (const tail of tails) {
    const kept: Scene = { ...scene, keep: new Set(tail) };
    const low = apartZoom(kept, floor);
    const first = fitZoom(kept, visible, Math.max(most, low));
    if (first < low - EPSILON) continue;
    const framed = settle(kept, low, first, false) ?? settle(kept, low, first, true);
    if (framed) return finish(framed);
  }
  return finish(pushIn(scene, floor, ideal));
}

/**
 * How the camera gets to the next shot. Same shot (first paint, reconnect, resize): no swoop.
 * Moves on the viewer's turn and into or out of big moments; cuts otherwise.
 */
export function transitionFor({
  prev,
  next,
  yourTurn,
  reducedMotion,
}: TransitionInput): Transition {
  if (prev === null || prev.key === next.key) return 'none';
  if (reducedMotion) return 'cut';
  const big = next.fromMoment || prev.fromMoment || next.target.kind === 'crane';
  return yourTurn || big ? 'move' : 'cut';
}
