import type { PlayerId } from '@secret-hitler/core';
import { DRIFT, type Shot, type Tier } from '../../features/game/utils/camera.ts';
import {
  benchesOf,
  labelScale,
  type Framing,
  type Viewport,
} from '../../features/game/utils/framing.ts';
import type { Orientation, Point, Rect } from '../../features/game/utils/seats.ts';

export const EPSILON = 1e-9;

/**
 * A real screen in px with the chrome `GameFrame` lays over it: the pills' band on top, the
 * caption at the bottom and a policy rail down each side (`rail` is its inset, `--rail-l` /
 * `--rail-r`: the rail, its gap and the safe area). The camera frames the box between them
 * (`stage-box`).
 */
export type Screen = {
  label: string;
  tier: Tier;
  /** The camera box's orientation. */
  orientation: Orientation;
  width: number;
  height: number;
  top: number;
  caption: number;
  rail: number;
};

const ROWS: [string, Tier, Orientation, number, number, number, number, number][] = [
  ['320 × 568', 'compact', 'portrait', 320, 568, 52, 72, 38],
  ['375 × 667', 'compact', 'portrait', 375, 667, 56, 72, 43],
  ['Pixel 7', 'compact', 'portrait', 412, 839, 56, 72, 46],
  ['768 × 1024', 'medium', 'portrait', 768, 1024, 60, 112, 64],
  ['915 × 412', 'medium', 'landscape', 915, 412, 60, 112, 64],
  ['1280 × 800', 'wide', 'landscape', 1280, 800, 60, 96, 84],
  ['1440 × 900', 'wide', 'landscape', 1440, 900, 60, 96, 84],
];

export const SCREENS: Screen[] = ROWS.map(
  ([label, tier, orientation, width, height, top, caption, rail]) => ({
    label,
    tier,
    orientation,
    width,
    height,
    top,
    caption,
    rail,
  }),
);

/** The camera box in px: the screen less the pills' band, the caption and both rails. */
export const boxOf = (s: Screen) => ({
  width: s.width - 2 * s.rail,
  height: s.height - s.top - s.caption,
});

/** What `Stage` hands the camera on this screen. */
export const viewportOf = (s: Screen, cover: number, badges = false): Viewport => ({
  orientation: s.orientation,
  cover,
  ...boxOf(s),
  above: s.top,
  left: s.rail,
  right: s.rail,
  badges,
});

/**
 * Where a stage point lands in the camera box on one axis, worked out independently of the
 * module: the camera scales by `z` about the box centre and translates by `t`, then the drift
 * grows everything by `g` about the focus.
 */
export function onScreen(p: number, t: number, z: number, g = 1, focus = p) {
  const at = (q: number) => 50 + t + z * (q - 50);
  return at(focus) + g * (at(p) - at(focus));
}

/** The stage row showing at the screen's top edge, at drift growth `g`. */
export function rowAtTop(s: Screen, { y, z, focus }: Framing, g = 1) {
  const top = (-s.top / boxOf(s).height) * 100;
  return focus.y + (top - onScreen(focus.y, y, z)) / (g * z);
}

/** One framing problem: a shot over a table on a real screen. */
export type Case = {
  label: string;
  screen: Screen;
  shot: Shot;
  seats: Map<PlayerId, Point>;
  viewport: Viewport;
};

/** A box on the screen in px. */
export type PxBox = {
  id: string;
  g: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

const growthsOf = (shot: Shot) => (shot.drift ? [1, 1 + DRIFT] : [1]);

/** Every bench's whole footprint (sign, ballot, plates, badge) on the screen in px, per growth. */
export function benchBoxes({ screen, shot, seats, viewport }: Case, f: Framing): PxBox[] {
  const box = boxOf(screen);
  const px = (x: number, y: number) => ({
    x: screen.rail + (x / 100) * box.width,
    y: screen.top + (y / 100) * box.height,
  });
  return growthsOf(shot).flatMap((g) =>
    benchesOf(seats, viewport).map((b) => {
      const k = g * labelScale(f.z);
      const cx = onScreen(b.at.x, f.x, f.z, g, f.focus.x);
      const cy = onScreen(b.at.y, f.y, f.z, g, f.focus.y);
      const a = px(cx - k * b.left, cy - k * b.top);
      const c = px(cx + k * b.right, cy + k * b.bottom);
      return { id: b.id, g, left: a.x, right: c.x, top: a.y, bottom: c.y };
    }),
  );
}

/** A stage rect (the rostrum) on the screen in px, per growth. */
export function rectBoxes({ screen, shot }: Case, f: Framing, r: Rect): PxBox[] {
  const box = boxOf(screen);
  return growthsOf(shot).map((g) => {
    const x = (q: number) => screen.rail + (onScreen(q, f.x, f.z, g, f.focus.x) / 100) * box.width;
    const y = (q: number) => screen.top + (onScreen(q, f.y, f.z, g, f.focus.y) / 100) * box.height;
    return {
      id: 'rostrum',
      g,
      left: x(r.x),
      right: x(r.x + r.w),
      top: y(r.y),
      bottom: y(r.y + r.h),
    };
  });
}

const PX = 1e-6;

const overlaps = (a: PxBox, b: PxBox) =>
  a.left < b.right - PX && b.left < a.right - PX && a.top < b.bottom - PX && b.top < a.bottom - PX;

/** Whether the footprints of two different benches of `ids` overlap, in `boxes`. */
export function touching(boxes: PxBox[], ids: readonly string[]) {
  const own = boxes.filter((b) => ids.includes(b.id));
  return own.some((a, i) => own.slice(i + 1).some((b) => a.id !== b.id && overlaps(a, b)));
}

/** The screen's bottom edge of the box above a close-up covering `cover` of it. */
const floorOf = (s: Screen, cover: number) => s.height - s.caption - cover * boxOf(s).height;

/** Whole between the rails, below the corner row and above the close-up and caption. */
export const inFrame = (b: PxBox, s: Screen, cover: number) =>
  b.left >= s.rail - PX &&
  b.right <= s.width - s.rail + PX &&
  b.top >= s.top - PX &&
  b.bottom <= floorOf(s, cover) + PX;

/**
 * Rule 2: wholly inside (between the rails, under the corner row; the tray and caption may hide
 * its foot) or wholly out (off the screen past a rail or over the corner row, or under the
 * tray). Never across a rail or the corner row, and never peeking past one.
 */
export function clearOfEdges(b: PxBox, s: Screen, cover: number) {
  const out =
    b.right <= PX || b.left >= s.width - PX || b.bottom <= PX || b.top >= floorOf(s, cover) - PX;
  const inside = b.left >= s.rail - PX && b.right <= s.width - s.rail + PX && b.top >= s.top - PX;
  return out || inside;
}
