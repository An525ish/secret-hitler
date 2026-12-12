import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Bench, Rostrum, YourSeat, type Occupant } from './chamberParts';

/**
 * A list over the art, which is hidden from assistive tech: your seat's item, then one per bench
 * (`null` for none), each lined up on its bench (`chamber-tag`).
 */
type Tags = { label: string; seat: ReactNode; benches: readonly ReactNode[]; className?: string };

type Props = {
  /**
   * Who sits on each bench (`null` leaves it empty). The first two are your neighbours on the
   * front row, the rest share the horseshoe, alternating left and right back to the rostrum.
   */
  benches: readonly (Occupant | null)[];
  /** Your seat at the front: your character (`null` while unknown), its nameplate text, and whether you host. */
  seat: { avatar: number | null; name: string; host?: boolean };
  /** The speaker's lamp on the rostrum. It comes on once when this turns true. */
  lit?: boolean;
  /** The only readable, tappable part: names and controls over the seats. */
  tags?: Tags | undefined;
  className?: string | undefined;
};

/** Degrees kept clear at the far end (the rostrum) and where the horseshoe starts beside you. */
const ROSTRUM_GAP = 36;
const ARC_FROM = 58;
/** Depth scale: far benches shrink to `FAR`, near ones grow by `GROWTH`; your seat is bigger. */
const FAR = 0.7;
const GROWTH = 0.5;
const SEAT_SCALE = 1.9;
/** Your neighbours flank your seat on the front row, a little behind it and smaller. */
const NEIGHBOURS: readonly Spot[] = [
  { ux: -0.56, uy: 0.94, s: 1.3 },
  { ux: 0.56, uy: 0.94, s: 1.3 },
];

/** A point on the unit circle (`chamber.css` stretches it to the ellipse) and its depth scale. */
type Spot = { ux: number; uy: number; s: number };

/** Rounded, so the server and every browser engine print the same style attribute. */
const round = (n: number) => Math.round(n * 1000) / 1000;

/** 90deg is the near end, 270deg the far end (screen y points down). */
function spotAt(deg: number): Spot {
  const rad = (deg * Math.PI) / 180;
  const uy = Math.sin(rad);
  return { ux: round(Math.cos(rad)), uy: round(uy), s: round(FAR + (GROWTH * (uy + 1)) / 2) };
}

/** `chamber.css` makes `--ry` this share of `--rx`. */
const SQUASH = 0.4;
/** Samples per arc when measuring it: under a degree apart, finer than anyone can see. */
const STEPS = 100;

/**
 * `k` angles from `from` to `to`, both ends included (one bench sits midway), an equal distance
 * apart along the squashed ellipse. Equal angles would bunch benches at the sides.
 */
function arc(k: number, from: number, to: number): number[] {
  const point = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: Math.cos(rad), y: SQUASH * Math.sin(rad) };
  };
  const marks = [{ deg: from, walked: 0 }];
  let prev = point(from);
  let walked = 0;
  for (let i = 1; i <= STEPS; i++) {
    const deg = from + ((to - from) * i) / STEPS;
    const next = point(deg);
    walked += Math.hypot(next.x - prev.x, next.y - prev.y);
    marks.push({ deg, walked });
    prev = next;
  }
  return Array.from({ length: k }, (_, j) => {
    const target = walked * (k === 1 ? 0.5 : j / (k - 1));
    return marks.find((m) => m.walked >= target - 1e-9)?.deg ?? to;
  });
}

/** Your neighbours first, then the horseshoe alternating left and right back to the rostrum. */
function benchSpots(n: number): Spot[] {
  const front = NEIGHBOURS.slice(0, n);
  const rest = n - front.length;
  const left = arc(Math.ceil(rest / 2), 90 + ARC_FROM, 270 - ROSTRUM_GAP).map(spotAt);
  const right = arc(Math.floor(rest / 2), 90 - ARC_FROM, -90 + ROSTRUM_GAP).map(spotAt);
  return [...front, ...left.flatMap((spot, i) => (right[i] ? [spot, right[i]] : [spot]))];
}

const placed = ({ ux, uy, s }: Spot, z = Math.round((uy + 1) * 50)): CSSProperties =>
  ({ '--ux': ux, '--uy': uy, '--s': s, '--z': z }) as CSSProperties;

const SEAT_SPOT: Spot = { ...spotAt(90), s: SEAT_SCALE };
const SEAT_Z = 200;

/**
 * The Assembly in miniature: a marble floor in perspective, a horseshoe of benches, the
 * rostrum at the far end, and your seat at the front. Decorative apart from `tags`; props only,
 * no state.
 */
export function Chamber({ benches, seat, lit = true, tags, className }: Props) {
  const spots = benchSpots(benches.length);
  return (
    <div className={cn('chamber-scene', className)}>
      <div aria-hidden className="isolate chamber-enter">
        <div className="sunburst chamber-far" />
        <div className="chamber-floorbox">
          <div className="chamber-floor" />
        </div>
        <div className="chamber-carpet" />
        <Rostrum lit={lit} />
        {benches.map((seat, i) => {
          const spot = spots[i];
          return spot && <Bench key={i} seat={seat} order={i} style={placed(spot)} />;
        })}
        <YourSeat {...seat} style={placed(SEAT_SPOT, SEAT_Z)} />
      </div>
      {tags && (
        <ul aria-label={tags.label} className={cn('chamber-enter z-1', tags.className)}>
          <li className="chamber-tag" style={placed(SEAT_SPOT, SEAT_Z)}>
            {tags.seat}
          </li>
          {tags.benches.map((tag, i) => {
            const spot = spots[i];
            return (
              tag &&
              spot && (
                <li key={i} className="chamber-tag" style={placed(spot)}>
                  {tag}
                </li>
              )
            );
          })}
        </ul>
      )}
    </div>
  );
}
