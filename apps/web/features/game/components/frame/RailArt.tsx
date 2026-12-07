import type { Party, Power } from '@secret-hitler/core';
import { INSIGNIA, InsigniaDefs, PolicyArtDefs, type InsigniaName } from '@/shared/components/art';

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

/**
 * Everything one rail draws more than once: the card art's fills (foil, lacquer, the faction
 * patterns), the insignia (medallion, laurel, its powers), the column's tint and the win glow.
 */
export function RailDefs(props: { p: string; party: Party; powers: readonly (Power | null)[] }) {
  const { p, party, powers } = props;
  const names: InsigniaName[] = [
    'laurel',
    ...new Set(powers.filter((x): x is Power => x !== null)),
  ];
  return (
    <>
      <PolicyArtDefs p={p} />
      <InsigniaDefs p={p} names={names} />
      <defs>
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

/** A symbol from the defs, `size` square and centred on (x, y). */
function Use({ href, x, y, size }: { href: string; x: number; y: number; size: number }) {
  return <use href={href} x={x - size / 2} y={y - size / 2} width={size} height={size} />;
}

const MEDAL = 2 * (INSIGNIA.medal + 0.4);

/** A bronze medallion at (x, y), `scale` of a well's, with insignia `name` struck on it. */
export function Medallion(props: {
  p: string;
  name?: InsigniaName;
  x: number;
  y: number;
  scale?: number;
}) {
  const { p, name, x, y, scale = 1 } = props;
  return (
    <>
      <Use href={railHref(p, 'medal')} x={x} y={y} size={MEDAL * scale} />
      {name && <Use href={railHref(p, `ins-${name}`)} x={x} y={y} size={INSIGNIA.glyph * scale} />}
    </>
  );
}

/** The win well's laurel and crown, centred on (x, y). */
export function Laurel({ p, x, y }: { p: string; x: number; y: number }) {
  return <Use href={railHref(p, 'ins-laurel')} x={x} y={y} size={INSIGNIA.laurel} />;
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
