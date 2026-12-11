import { useId } from 'react';
import type { Glyph } from './Emblem';
import { PolicyArtDefs } from './PolicyArt';
import { ART, r, type InsigniaName } from './insigniaArt';

/**
 * The insignia (`insigniaArt.ts`): the powers, the win's laurel and crown, the veto's cross and
 * the HUD's menu and log, drawn as engraved brass. Each is a foil line with a dark groove down its
 * middle over a struck shadow, one stroke weight across the set. Powers sit on a bronze medallion.
 * The rails draw them from `<symbol>`s (`InsigniaDefs`); a board slot or a HUD button draws one on
 * its own (`InsigniaSvg`). Art only: the meaning lives in the label beside it.
 */
export type { InsigniaName };

/** Sizes in the rail's units: the medallion's radius, a power's box, the laurel's box. */
export const INSIGNIA = { medal: 8.6, glyph: 11.5, laurel: 17, stroke: 1.15 } as const;

/** A line `stroke` units wide, in the 24-unit box of a glyph drawn `size` wide. */
export const strokeFor = (size: number, stroke: number = INSIGNIA.stroke) => (stroke * 24) / size;

/** One insignia in its 24-unit box: struck shadow, foil, then the engraved groove. */
export function Engraving({ p, name, stroke }: { p: string; name: InsigniaName; stroke: number }) {
  const { lines, solids, grooves } = ART[name];
  const foil = `url(#${p}-ifoil)`;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <g transform={`translate(0 ${r(stroke * 0.45)})`} className="fill-ink-950 stroke-ink-950">
        {lines && <path d={lines} fill="none" strokeWidth={stroke} />}
        {solids && <path d={solids} strokeWidth={stroke * 0.4} />}
      </g>
      {lines && <path d={lines} fill="none" stroke={foil} strokeWidth={stroke} />}
      {solids && <path d={solids} fill={foil} stroke={foil} strokeWidth={stroke * 0.4} />}
      <g fill="none" className="stroke-ink-950/60" strokeWidth={stroke * 0.32}>
        {lines && <path d={lines} />}
        {grooves && <path d={grooves} />}
      </g>
    </g>
  );
}

/** A bronze medallion centred on the origin: a foil rim, a beaded ring and an engraved ring. */
export function Medal({ p }: { p: string }) {
  const rad = INSIGNIA.medal;
  return (
    <g>
      <circle r={rad} className="fill-ink-950" />
      <circle r={rad - 0.5} className="fill-ink-900" />
      <circle r={rad - 0.5} fill={`url(#${p}-coin)`} />
      <circle r={rad - 0.5} fill="none" stroke={`url(#${p}-foil)`} strokeWidth={0.8} />
      <circle
        r={rad - 1.5}
        fill="none"
        className="stroke-brass/40"
        strokeWidth={0.5}
        strokeLinecap="round"
        strokeDasharray="0 1.15"
      />
      <circle r={rad - 2.2} fill="none" className="stroke-ink-950/80" strokeWidth={0.4} />
    </g>
  );
}

/** The insignia's own fills. Needs `PolicyArtDefs` with the same prefix for the foil. */
function Fills({ p }: { p: string }) {
  return (
    <>
      <linearGradient
        id={`${p}-ifoil`}
        gradientUnits="userSpaceOnUse"
        x1={6}
        y1={2}
        x2={14}
        y2={22}
      >
        <stop
          offset={0}
          className="[stop-color:color-mix(in_oklch,var(--color-brass),var(--color-paper)_55%)]"
        />
        <stop offset={0.4} className="[stop-color:var(--color-brass)]" />
        <stop offset={0.7} className="[stop-color:var(--color-brass-strong)]" />
        <stop
          offset={1}
          className="[stop-color:color-mix(in_oklch,var(--color-brass-strong),var(--color-ink-950)_35%)]"
        />
      </linearGradient>
      <radialGradient id={`${p}-coin`} cx={0.36} cy={0.3} r={0.8}>
        <stop offset={0} className="[stop-color:var(--color-brass)] [stop-opacity:0.3]" />
        <stop offset={0.55} className="[stop-color:var(--color-brass-strong)] [stop-opacity:0.1]" />
        <stop offset={1} className="[stop-color:var(--color-ink-950)] [stop-opacity:0.35]" />
      </radialGradient>
    </>
  );
}

/**
 * The rail's symbols: the fills, `${p}-medal` (18 units square, centred) and `${p}-ins-<name>`
 * for each insignia, its line weight set for the size the rail draws it at.
 */
export function InsigniaDefs({ p, names }: { p: string; names: readonly InsigniaName[] }) {
  const m = INSIGNIA.medal + 0.4;
  return (
    <defs>
      <Fills p={p} />
      <symbol id={`${p}-medal`} viewBox={`${-m} ${-m} ${2 * m} ${2 * m}`} overflow="visible">
        <Medal p={p} />
      </symbol>
      {names.map((name) => (
        <symbol key={name} id={`${p}-ins-${name}`} viewBox="0 0 24 24" overflow="visible">
          <Engraving
            p={p}
            name={name}
            stroke={strokeFor(name === 'laurel' ? INSIGNIA.laurel : INSIGNIA.glyph)}
          />
        </symbol>
      ))}
    </defs>
  );
}

/** One insignia on its own, sized by `className`: a power on its medallion, or the laurel. */
export function InsigniaSvg({ name, className }: { name: InsigniaName; className?: string }) {
  const p = `ins-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const m = INSIGNIA.medal + 0.4;
  const g = INSIGNIA.glyph;
  const laurel = name === 'laurel';
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={laurel ? '0 0 24 24' : `${-m} ${-m} ${2 * m} ${2 * m}`}
      overflow="visible"
      className={className}
    >
      <PolicyArtDefs p={p} />
      <defs>
        <Fills p={p} />
      </defs>
      {laurel ? (
        <Engraving p={p} name="laurel" stroke={strokeFor(INSIGNIA.laurel)} />
      ) : (
        <>
          <Medal p={p} />
          <svg x={-g / 2} y={-g / 2} width={g} height={g} viewBox="0 0 24 24" overflow="visible">
            <Engraving p={p} name={name} stroke={strokeFor(g)} />
          </svg>
        </>
      )}
    </svg>
  );
}

/** An insignia flat in `currentColor`, for a text-sized mark beside its label: no groove. */
export function FlatInsignia({
  name,
  className,
}: {
  name: InsigniaName;
  className?: string | undefined;
}) {
  const { lines, solids } = ART[name];
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {lines && <path d={lines} />}
      {solids && <path d={solids} fill="currentColor" strokeWidth={0.9} />}
    </svg>
  );
}

/** A party emblem struck in foil at (x, y), its shadow a hair below. Needs `PolicyArtDefs`. */
export function FoilEmblem(props: {
  p: string;
  id: string;
  icon: Glyph;
  x: number;
  y: number;
  size: number;
}) {
  const { p, id, icon: Icon, x, y, size } = props;
  const box = { x: x - size / 2, y: y - size / 2, width: size, height: size };
  return (
    <>
      <mask id={`${p}-${id}`} maskUnits="userSpaceOnUse" {...box}>
        <svg {...box} viewBox="0 0 24 24" className="text-paper">
          <Icon />
        </svg>
      </mask>
      <svg {...box} y={box.y + size * 0.05} viewBox="0 0 24 24" className="text-ink-950">
        <Icon />
      </svg>
      <rect {...box} fill={`url(#${p}-foil)`} mask={`url(#${p}-${id})`} />
    </>
  );
}

const SEAL = (() => {
  const n = 14;
  const bulge = [5.5, 5.15, 5.4, 5.25, 5.6, 5.1, 5.45];
  let d = 'M4.7 0';
  for (let i = 0; i < n; i++) {
    const a1 = ((i + 0.5) * 2 * Math.PI) / n;
    const a2 = ((i + 1) * 2 * Math.PI) / n;
    const c = bulge[i % bulge.length]!;
    d += `Q${r(c * Math.cos(a1))} ${r(c * Math.sin(a1))} ${r(4.7 * Math.cos(a2))} ${r(4.7 * Math.sin(a2))}`;
  }
  return `${d}Z`;
})();

/** The veto, unlocked: an oxblood wax seal at (x, y), a brass ring pressed in, the cross struck. */
export function WaxSeal({ p, x, y }: { p: string; x: number; y: number }) {
  const g = 5.6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={SEAL} transform="translate(0 0.5)" className="fill-ink-950/70" />
      <path d={SEAL} className="fill-fascist-deep stroke-ink-950" strokeWidth={0.4} />
      <path
        d="M-3.9 -2A4.4 4.4 0 0 1 -1.6 -4.1"
        fill="none"
        className="stroke-paper/25"
        strokeWidth={0.5}
        strokeLinecap="round"
      />
      <circle r={3.5} className="fill-ink-950/30" />
      <circle r={3.8} fill="none" stroke={`url(#${p}-foil)`} strokeWidth={0.6} />
      <svg x={-g / 2} y={-g / 2} width={g} height={g} viewBox="0 0 24 24" overflow="visible">
        <Engraving p={p} name="veto" stroke={strokeFor(g, 0.8)} />
      </svg>
    </g>
  );
}
