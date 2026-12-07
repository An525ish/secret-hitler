import { useId } from 'react';
import type { Policy } from '@secret-hitler/core';
import { Dove, Lizard, type Glyph } from './Emblem';

/**
 * The policy card's art, drawn in one 50 × 70 box: the Liberal and Fascist faces and the lacquer
 * back. Cards, the table's backs and the rails' wells all draw from here, so a policy looks the
 * same wherever it lands. Ids carry a prefix `p`, so several drawings can share a page.
 */
export const CARD = { width: 50, height: 70 } as const;

/** `full` for cards from about 3.5rem wide; `mini` keeps the colour, pattern and glyph only. */
export type CardDetail = 'full' | 'mini';

const url = (p: string, name: string) => `url(#${p}-${name})`;

const FACE: Record<Policy, { base: string; glyph: Glyph; word: string; pattern: string }> = {
  liberal: { base: 'fill-liberal-deep', glyph: Dove, word: 'LIBERAL', pattern: 'stripes' },
  fascist: { base: 'fill-fascist-deep', glyph: Lizard, word: 'FASCIST', pattern: 'dots' },
};

const FOIL_LIT = '[stop-color:color-mix(in_oklch,var(--color-brass),var(--color-paper)_50%)]';
const FOIL_FOLD =
  '[stop-color:color-mix(in_oklch,var(--color-brass-strong),var(--color-ink-950)_40%)]';

/** A frame inset `i` from the card edge with its corners stepped in by `s`: the Deco rule. */
function stepped(i: number, s: number): string {
  const l = i;
  const t = i;
  const r = CARD.width - i;
  const b = CARD.height - i;
  return [
    `M${l + s} ${t}H${r - s}V${t + s}H${r}V${b - s}H${r - s}V${b}H${l + s}V${b - s}H${l}`,
    `V${t + s}H${l + s}Z`,
  ].join('');
}

const chevrons = (y: number, dir: 1 | -1) =>
  [0, 1.6, 3.2]
    .map((d) => `M${21 - d} ${y + dir * d}L25 ${y + dir * (d + 2.4)}L${29 + d} ${y + dir * d}`)
    .join('');

const RAYS = Array.from({ length: 24 }, (_, i) => {
  const a = (i * Math.PI) / 12;
  const p = (r: number) =>
    `${Math.round((25 + r * Math.cos(a)) * 100) / 100} ${Math.round((29 + r * Math.sin(a)) * 100) / 100}`;
  return `M${p(14)}L${p(i % 2 ? 17 : 19.5)}`;
}).join('');

const BACK_RAYS = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8;
  const x = Math.round((25 + 40 * Math.cos(a)) * 10) / 10;
  const y = Math.round((35 + 40 * Math.sin(a)) * 10) / 10;
  return `M25 35L${x} ${y}`;
}).join('');

/** Everything the faces and the back fill with: foil, light, the faction patterns. */
export function PolicyArtDefs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-foil`} x1={0} y1={0} x2={0.4} y2={1}>
        <stop offset={0} className={FOIL_LIT} />
        <stop offset={0.42} className="[stop-color:var(--color-brass)]" />
        <stop offset={0.6} className="[stop-color:var(--color-brass-strong)]" />
        <stop offset={1} className={FOIL_FOLD} />
      </linearGradient>
      {/* Printed paper under a lamp: lit at the top, sinking to ink at the foot. */}
      <linearGradient id={`${p}-light`} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} className="[stop-color:var(--color-paper)] [stop-opacity:0.2]" />
        <stop offset={0.42} className="[stop-color:var(--color-paper)] [stop-opacity:0]" />
        <stop offset={1} className="[stop-color:var(--color-ink-950)] [stop-opacity:0.45]" />
      </linearGradient>
      <radialGradient id={`${p}-halo`} cx={0.5} cy={0.5} r={0.5}>
        <stop offset={0.55} className="[stop-color:var(--color-paper)] [stop-opacity:0.16]" />
        <stop offset={1} className="[stop-color:var(--color-paper)] [stop-opacity:0]" />
      </radialGradient>
      <linearGradient id={`${p}-lacquer`} x1={0} y1={0} x2={0.6} y2={1}>
        <stop offset={0} className="[stop-color:var(--color-ink-800)]" />
        <stop offset={0.5} className="[stop-color:var(--color-ink-900)]" />
        <stop offset={1} className="[stop-color:var(--color-ink-950)]" />
      </linearGradient>
      <pattern
        id={`${p}-stripes`}
        width={3}
        height={3}
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width={1} height={3} className="fill-paper/10" />
      </pattern>
      <pattern id={`${p}-dots`} width={2.8} height={2.8} patternUnits="userSpaceOnUse">
        <circle cx={1.4} cy={1.4} r={0.62} className="fill-ink-950/35" />
      </pattern>
    </defs>
  );
}

/** A glyph from the emblem set, drawn in its own 24-unit box at (x, y). */
function GlyphAt({ icon: Icon, x, y, size }: { icon: Glyph; x: number; y: number; size: number }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" className="text-paper">
      <Icon />
    </svg>
  );
}

/**
 * A policy face: the faction's colour and pattern on lit paper, in a foil Deco frame. Full detail
 * adds the sunburst medallion, the chevrons and the name plate; mini keeps a bold foil rule, the
 * glyph and a foil bar where the name sits, so it still reads at a well's size.
 */
export function PolicyFaceArt({
  p,
  policy,
  detail,
}: {
  p: string;
  policy: Policy;
  detail: CardDetail;
}) {
  const face = FACE[policy];
  const ground = (
    <>
      <rect width={CARD.width} height={CARD.height} className={face.base} />
      <rect width={CARD.width} height={CARD.height} fill={url(p, face.pattern)} />
      <rect width={CARD.width} height={CARD.height} fill={url(p, 'light')} />
    </>
  );

  if (detail === 'mini') {
    return (
      <>
        {ground}
        <rect
          x={3}
          y={3}
          width={44}
          height={64}
          rx={2.5}
          fill="none"
          stroke={url(p, 'foil')}
          strokeWidth={2.6}
        />
        <circle cx={25} cy={30} r={17} fill={url(p, 'halo')} />
        <GlyphAt icon={face.glyph} x={8} y={13} size={34} />
        <rect x={13} y={55} width={24} height={4.5} rx={1} fill={url(p, 'foil')} />
      </>
    );
  }

  return (
    <>
      {ground}
      <rect
        x={2.2}
        y={2.2}
        width={45.6}
        height={65.6}
        rx={2.4}
        fill="none"
        stroke={url(p, 'foil')}
        strokeWidth={1.1}
      />
      <path d={stepped(4.6, 2.6)} fill="none" className="stroke-brass/55" strokeWidth={0.55} />
      <path d={chevrons(7.4, 1)} fill="none" stroke={url(p, 'foil')} strokeWidth={0.7} />

      <path d={RAYS} className="stroke-brass/45" strokeWidth={0.6} />
      <circle
        cx={25}
        cy={29}
        r={13}
        className="fill-ink-950/30"
        stroke={url(p, 'foil')}
        strokeWidth={1.1}
      />
      <circle
        cx={25}
        cy={29}
        r={11.2}
        fill={url(p, 'halo')}
        className="stroke-brass/40"
        strokeWidth={0.45}
      />
      <GlyphAt icon={face.glyph} x={14} y={18} size={22} />

      <path d="M7 47.6H43" className="stroke-brass/50" strokeWidth={0.45} />
      <rect
        x={7.5}
        y={49.2}
        width={35}
        height={10.2}
        rx={1}
        className="fill-ink-950/40"
        stroke={url(p, 'foil')}
        strokeWidth={0.75}
      />
      <text
        x={25}
        y={56.9}
        textAnchor="middle"
        fontSize={6.6}
        letterSpacing={0.9}
        className="fill-paper font-display font-black"
      >
        {face.word}
      </text>
      <path d="M14 64.2H22.6M27.4 64.2H36" className="stroke-brass/55" strokeWidth={0.45} />
      <path d="M25 62.4L26.8 64.2L25 66L23.2 64.2Z" fill={url(p, 'foil')} />
    </>
  );
}

/** A policy face on its own, sized by `className`: a track's filled slot, a chip. Art only. */
export function PolicyFaceSvg(props: { policy: Policy; detail?: CardDetail; className?: string }) {
  const { policy, detail = 'mini', className } = props;
  const p = `face-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${CARD.width} ${CARD.height}`}
      className={className}
    >
      <PolicyArtDefs p={p} />
      <PolicyFaceArt p={p} policy={policy} detail={detail} />
    </svg>
  );
}

/**
 * The back: black lacquer under faint brass rays, a stepped inner rule, chevrons top and foot
 * and a foil diamond. The table's face-down cards draw the same.
 */
export function PolicyBackArt({ p, detail = 'full' }: { p: string; detail?: CardDetail }) {
  return (
    <>
      <rect width={CARD.width} height={CARD.height} fill={url(p, 'lacquer')} />
      <path d={BACK_RAYS} className="stroke-brass/8" strokeWidth={0.9} />
      <rect
        x={1.6}
        y={1.6}
        width={46.8}
        height={66.8}
        rx={2.6}
        fill="none"
        className="stroke-brass/55"
        strokeWidth={detail === 'mini' ? 2 : 1}
      />
      {detail === 'full' && (
        <>
          <path d={stepped(5, 2.8)} fill="none" className="stroke-brass/35" strokeWidth={0.7} />
          <path d={chevrons(8.4, 1)} fill="none" className="stroke-brass/45" strokeWidth={0.7} />
          <path d={chevrons(61.6, -1)} fill="none" className="stroke-brass/45" strokeWidth={0.7} />
        </>
      )}
      <path
        d="M25 26L34 35L25 44L16 35Z"
        className="fill-ink-950 stroke-brass/70"
        strokeWidth={0.8}
      />
      <path d="M25 30.2L29.8 35L25 39.8L20.2 35Z" fill={url(p, 'foil')} />
    </>
  );
}
