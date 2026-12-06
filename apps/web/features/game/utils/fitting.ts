import type { PlayerId } from '@secret-hitler/core';
import { Z } from './camera.ts';
import type { Point, Rect } from './seats.ts';

const EPSILON = 1e-9;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The label layer's scale at camera zoom `z`, as `cam-label` sets it. */
export const labelScale = (z: number) => 1 + (z - 1) * 0.5;

/** A bench's point and its reach in box percent at label scale 1. */
export type Bench = {
  id: PlayerId;
  at: Point;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

type Span = [number, number];
/** One thing on screen with no pan, over the whole drift. `kept` must show whole. */
type Item = { x: Span; y: Span; kept: boolean; bench: boolean };

export type Scene = {
  benches: Bench[];
  keep: Set<PlayerId> | 'all';
  rostrum: Rect | null;
  origin: Point;
  growths: number[];
};

const spanOf = (values: number[]): Span => [Math.min(...values), Math.max(...values)];

/** Where every bench (and the rostrum, when framed) lands at zoom `z`, before the pan. */
export function itemsAt({ benches, keep, rostrum, origin, growths }: Scene, z: number): Item[] {
  const s = labelScale(z);
  const at = (q: number, o: number, g: number) => 50 + z * (o - 50) + g * z * (q - o);
  const items = benches.map((b): Item => {
    const xs = growths.flatMap((g) => {
      const c = at(b.at.x, origin.x, g);
      return [c - g * s * b.left, c + g * s * b.right];
    });
    const ys = growths.flatMap((g) => {
      const c = at(b.at.y, origin.y, g);
      return [c - g * s * b.top, c + g * s * b.bottom];
    });
    return { x: spanOf(xs), y: spanOf(ys), kept: keep === 'all' || keep.has(b.id), bench: true };
  });
  if (rostrum) {
    const xs = growths.flatMap((g) => [rostrum.x, rostrum.x + rostrum.w].map((q) => at(q, origin.x, g)));
    const ys = growths.flatMap((g) => [rostrum.y, rostrum.y + rostrum.h].map((q) => at(q, origin.y, g)));
    items.push({ x: spanOf(xs), y: spanOf(ys), kept: true, bench: false });
  }
  return items;
}

/**
 * The benches with only the first (the viewer's) kept, or none: the rest only have to stay
 * clear of the edges.
 */
export const loose = (items: Item[], keepFirst: boolean) =>
  items.filter((i) => i.bench).map((i, index) => ({ ...i, kept: keepFirst && index === 0 }));

/** How many benches show whole above the close-up at pan `p`. */
export const wholeCount = (items: Item[], p: Point, visible: number) =>
  items.filter(
    (i) =>
      i.bench &&
      i.x[0] + p.x >= -EPSILON &&
      i.x[1] + p.x <= 100 + EPSILON &&
      i.y[0] + p.y >= -EPSILON &&
      i.y[1] + p.y <= visible + EPSILON,
  ).length;

/** The kept items' extent on both axes. */
export function keptSpan(items: Item[]): { x: Span; y: Span } | null {
  const kept = items.filter((i) => i.kept);
  if (!kept.length) return null;
  return {
    x: [Math.min(...kept.map((i) => i.x[0])), Math.max(...kept.map((i) => i.x[1]))],
    y: [Math.min(...kept.map((i) => i.y[0])), Math.max(...kept.map((i) => i.y[1]))],
  };
}

/** The closest zoom up to `most` at which every kept item fits the box above the close-up. */
export function fitZoom(scene: Scene, visible: number, most: number): number {
  const fits = (z: number) => {
    const span = keptSpan(itemsAt(scene, z));
    return !span || (span.x[1] - span.x[0] <= 100 + EPSILON && span.y[1] - span.y[0] <= visible + EPSILON);
  };
  if (fits(most)) return most;
  let [low, high] = [Z.fit, most];
  if (!fits(low)) return low;
  for (let i = 0; i < 30; i++) {
    const mid = (low + high) / 2;
    if (fits(mid)) low = mid;
    else high = mid;
  }
  return low;
}

/**
 * In box percent: the close-up's top (`visible`), and the screen's edges past the corner row
 * (`top`, at or under 0) and the rails (`left` at or under 0, `right` at or over 100).
 */
export type Edges = { visible: number; top: number; left: number; right: number };

/**
 * A bench that is not kept may sit wholly inside the box (its top below the corner row, clear
 * of both rails) or wholly out of what shows (off the screen past a rail or over the corner
 * row, or under the close-up or the caption), never across an edge.
 */
function clear(item: Item, x: number, y: number, e: Edges) {
  const [left, right, top, bottom] = [item.x[0] + x, item.x[1] + x, item.y[0] + y, item.y[1] + y];
  const out =
    right <= e.left + EPSILON ||
    left >= e.right - EPSILON ||
    bottom <= e.top + EPSILON ||
    top >= e.visible - EPSILON;
  return out || (left >= -EPSILON && right <= 100 + EPSILON && top >= -EPSILON);
}

/** Candidate pans on one axis, nearest the ideal first. */
function candidates(ideal: number, edges: number[], low: number, high: number): number[] {
  const all = [clamp(ideal, low, high), low, high, ...edges].filter(
    (v) => Number.isFinite(v) && v >= low - EPSILON && v <= high + EPSILON,
  );
  return [...new Set(all)].sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal));
}

/**
 * The pan nearest `ideal` that shows every kept item whole above the close-up, keeps every
 * other bench clear of the edges and shows no fog over the box (`most` caps the y pan). `null`
 * when there is none at this zoom.
 */
export function place(items: Item[], edges: Edges, ideal: Point, most: number): Point | null {
  const { visible } = edges;
  let [xLow, xHigh, yLow, yHigh] = [-Infinity, Infinity, -Infinity, most];
  for (const k of items.filter((i) => i.kept)) {
    xLow = Math.max(xLow, -k.x[0]);
    xHigh = Math.min(xHigh, 100 - k.x[1]);
    yLow = Math.max(yLow, -k.y[0]);
    yHigh = Math.min(yHigh, visible - k.y[1]);
  }
  if (xLow > xHigh + EPSILON || yLow > yHigh + EPSILON) return null;
  if (!Number.isFinite(xLow)) [xLow, xHigh] = [-400, 400];
  if (!Number.isFinite(yLow)) yLow = -400;
  const free = items.filter((i) => !i.kept && i.bench);
  const xs = candidates(
    ideal.x,
    free.flatMap((i) => [-i.x[0], 100 - i.x[1], edges.left - i.x[1], edges.right - i.x[0]]),
    xLow,
    xHigh,
  );
  const ys = candidates(
    ideal.y,
    free.flatMap((i) => [-i.y[0], edges.top - i.y[1], visible - i.y[0]]),
    yLow,
    yHigh,
  );
  let best: Point | null = null;
  let bestD = Infinity;
  for (const x of xs) {
    const dx = (x - ideal.x) ** 2;
    if (dx >= bestD) break;
    for (const y of ys) {
      const d = dx + (y - ideal.y) ** 2;
      if (d >= bestD) break;
      if (free.every((i) => clear(i, x, y, edges))) {
        best = { x, y };
        bestD = d;
        break;
      }
    }
  }
  return best;
}
