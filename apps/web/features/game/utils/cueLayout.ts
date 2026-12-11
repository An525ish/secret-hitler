import type { Shot } from './camera.ts';
import type { Framing } from './framing.ts';
import type { Point } from './seats.ts';

/** Where the turn cue sits in the camera box, in px from its top, and which way it points. */
export type CueLayout = {
  top: number;
  /** Degrees clockwise from "right" toward the player the table waits on, or `null`. */
  angle: number | null;
};

type Input = {
  shot: Shot;
  framing: Pick<Framing, 'x' | 'y' | 'z'>;
  /** Fraction of the box a close-up hides, from the top-down view (0 when none). */
  cover: number;
  box: { width: number; height: number };
  /** The waiting-on player's seat point in stage percent, or `null` for nobody. */
  actorAt: Point | null;
};

/** Half the order paper's height (taller while voting) plus a little air: it never touches the box's top or the tray. */
const EDGE = 64;

/**
 * A whole-room cue sits a touch above the table's geometric middle: the rostrum's lamp and glow
 * weigh the top of the room, so the true middle reads as low.
 */
const LIFT = 0.025;

/** Closer than this, the player is under the cue and an arrow would only point at itself. */
const NEAR = 64;

/**
 * Whole-room shots (wide, a bystander's drift, the crane) put the cue where the table's middle
 * lands on screen, so it sits in the horseshoe's open floor however the camera pans. A close
 * shot (seat, pair, deck) puts that middle on a bench, so the cue rides the top of what shows.
 */
const wholeRoom = ({ target, drift }: Shot) =>
  drift || target.kind === 'wide' || target.kind === 'crane';

const clamp = (v: number, low: number, high: number) =>
  Math.min(Math.max(v, low), Math.max(low, high));

/** Where a stage point lands in the box, in px, under the camera (`cam-label`'s own formula). */
const project = ({ x, y, z }: Pick<Framing, 'x' | 'y' | 'z'>, p: Point, box: Input['box']) => ({
  x: ((50 + x + z * (p.x - 50)) / 100) * box.width,
  y: ((50 + y + z * (p.y - 50)) / 100) * box.height,
});

export function cueLayout({ shot, framing, cover, box, actorAt }: Input): CueLayout {
  const visible = box.height * (1 - cover);
  const middle = project(framing, { x: 50, y: 50 }, box).y;
  const wanted = wholeRoom(shot) ? middle - LIFT * box.height : EDGE + 8;
  const top = clamp(wanted, EDGE, visible - EDGE);
  if (!actorAt) return { top, angle: null };
  const at = project(framing, actorAt, box);
  const dx = at.x - box.width / 2;
  const dy = at.y - top;
  if (Math.hypot(dx, dy) < NEAR) return { top, angle: null };
  return { top, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}
