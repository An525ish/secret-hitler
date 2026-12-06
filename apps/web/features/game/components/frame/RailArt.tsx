import { Ban, Trophy } from 'lucide-react';
import type { Party, Power } from '@secret-hitler/core';
import { PolicyArtDefs, type Glyph } from '@/shared/components/art';
import { POWER_META, ROLE_META } from '@/shared/constants/game';

/**
 * The rail's drawing units: a column 30 wide with a stepped cap, a well per slot and a stepped
 * foot. Both rails are drawn six rows tall, so they stand the same height and centre alike; the
 * Liberal rail's sixth row is an ornament.
 */
export const RAIL = {
  width: 30,
  step: 2.5,
  head: 33,
  well: { x: 4, width: 22, height: 30 },
  gap: 3.4,
  rows: 6,
  foot: 11,
} as const;

const { height: WH } = RAIL.well;

/** Where row `index` starts, from the rail's top: slot 1 first, the win slot last. */
export const wellTop = (index: number) => RAIL.head + index * (WH + RAIL.gap);

const BODY_END = wellTop(RAIL.rows) - RAIL.gap + RAIL.foot - 2 * RAIL.step;
export const RAIL_HEIGHT = BODY_END + 2 * RAIL.step;

/** The column's silhouette: a Deco ziggurat cap, straight sides, the same steps at the foot. */
export function columnPath(): string {
  const s = RAIL.step;
  const b = BODY_END;
  return [
    `M10 0H20V${s}H24V${2 * s}H28.5V${b}H24V${b + s}H20V${b + 2 * s}H10V${b + s}H6V${b}H1.5`,
    `V${2 * s}H6V${s}H10Z`,
  ].join('');
}

export const BODY = { top: 2 * RAIL.step, bottom: BODY_END } as const;

/** An id in one rail's defs: `p` is the rail's own prefix, so both rails share the page. */
export const railHref = (p: string, name: string) => `#${p}-${name}`;
export const railFill = (p: string, name: string) => `url(#${p}-${name})`;

const TINT: Record<Party, string> = {
  liberal: '[stop-color:var(--color-liberal-deep)]',
  fascist: '[stop-color:var(--color-fascist-deep)]',
};

function GlyphSymbol({ id, icon: Icon, bold = false }: { id: string; icon: Glyph; bold?: boolean }) {
  return (
    <symbol id={id} viewBox="0 0 24 24" overflow="visible">
      <Icon className={bold ? 'stroke-[2.4]' : undefined} />
    </symbol>
  );
}

/**
 * Everything one rail draws more than once: the card art's fills (foil, lacquer, the faction
 * patterns), the column's tint, the win well's glow and the glyphs.
 */
export function RailDefs(props: { p: string; party: Party; powers: readonly (Power | null)[] }) {
  const { p, party, powers } = props;
  const used = [...new Set(powers.filter((x): x is Power => x !== null))];
  return (
    <>
      <PolicyArtDefs p={p} />
      <defs>
        <GlyphSymbol id={`${p}-mark`} icon={ROLE_META[party].icon} />
        <GlyphSymbol id={`${p}-trophy`} icon={Trophy} bold />
        <GlyphSymbol id={`${p}-veto`} icon={Ban} bold />
        {used.map((power) => (
          <GlyphSymbol key={power} id={`${p}-${power}`} icon={POWER_META[power].icon} bold />
        ))}
        <linearGradient id={`${p}-tint`} x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} className={`${TINT[party]} [stop-opacity:0.95]`} />
          <stop offset={0.2} className={`${TINT[party]} [stop-opacity:0.55]`} />
          <stop offset={1} className={`${TINT[party]} [stop-opacity:0.3]`} />
        </linearGradient>
        <linearGradient id={`${p}-sheen`} x1={0} y1={0} x2={1} y2={0}>
          <stop offset={0} className="[stop-color:var(--color-ink-950)] [stop-opacity:0.45]" />
          <stop offset={0.3} className="[stop-color:var(--color-paper)] [stop-opacity:0.07]" />
          <stop offset={0.55} className="[stop-color:var(--color-paper)] [stop-opacity:0]" />
          <stop offset={1} className="[stop-color:var(--color-ink-950)] [stop-opacity:0.5]" />
        </linearGradient>
        <radialGradient id={`${p}-glow`} cx={0.5} cy={0.45} r={0.6}>
          <stop offset={0} className="[stop-color:var(--color-brass)] [stop-opacity:0.32]" />
          <stop offset={1} className="[stop-color:var(--color-brass)] [stop-opacity:0]" />
        </radialGradient>
      </defs>
    </>
  );
}

/** A glyph from the defs, upright and centred on (x, y). */
export function Mark(props: {
  p: string;
  name: string;
  x: number;
  y: number;
  size: number;
  className: string;
}) {
  const { p, name, x, y, size, className } = props;
  return (
    <use
      href={railHref(p, name)}
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      className={className}
    />
  );
}

/** A glyph cut into brass: a dark groove under a brass face, offset a hair down. */
export function Engraved(props: { p: string; name: string; x: number; y: number; size: number; bright?: boolean }) {
  const { bright = false, ...at } = props;
  return (
    <>
      <Mark {...at} y={at.y + 0.6} className="text-ink-950/90" />
      <Mark {...at} className={bright ? 'text-brass' : 'text-brass/55'} />
    </>
  );
}

/** The Liberal rail's sixth row: a foil fan, so both columns stand six rows tall. */
export function Fan({ p, y }: { p: string; y: number }) {
  const cx = RAIL.width / 2;
  const base = y + WH - 6;
  const rays = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI + (i * Math.PI) / 6;
    const x2 = Math.round((cx + 10 * Math.cos(a)) * 100) / 100;
    const y2 = Math.round((base + 10 * Math.sin(a)) * 100) / 100;
    return `M${cx} ${base}L${x2} ${y2}`;
  }).join('');
  return (
    <g>
      <path d={rays} className="stroke-brass/40" strokeWidth={0.7} />
      <path
        d={`M${cx - 11} ${base}A11 11 0 0 1 ${cx + 11} ${base}`}
        fill="none"
        stroke={railFill(p, 'foil')}
        strokeWidth={1}
      />
      <path d={`M${cx - 12} ${base}H${cx + 12}`} stroke={railFill(p, 'foil')} strokeWidth={1} />
      <path
        d={`M${cx} ${base - 3.2}L${cx + 2} ${base - 1.2}L${cx} ${base + 0.8}L${cx - 2} ${base - 1.2}Z`}
        fill={railFill(p, 'foil')}
      />
    </g>
  );
}

/** A thin double brass rule with a foil diamond, under the cap and over the foot. */
export function DecoRule({ p, y }: { p: string; y: number }) {
  const cx = RAIL.width / 2;
  return (
    <>
      <path d={`M5 ${y - 0.8}H25M5 ${y + 0.8}H25`} className="stroke-brass/45" strokeWidth={0.5} />
      <path
        d={`M${cx} ${y - 2}L${cx + 2} ${y}L${cx} ${y + 2}L${cx - 2} ${y}Z`}
        className="stroke-ink-950"
        strokeWidth={0.6}
        fill={railFill(p, 'foil')}
      />
    </>
  );
}
