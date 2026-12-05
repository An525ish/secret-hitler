import type { ReactNode } from 'react';

export const HATCH = 'fill-none stroke-ink-950/40';

export function Shade({ d }: { d: string }) {
  return <path d={d} className="fill-ink-950/40" />;
}

/** Form and cast shadow from the lamp at the upper left: one flat screen-print tone. */
export function Form({ d }: { d: string }) {
  return <path d={d} className="fill-ink-950/45" />;
}

/** Warm lamp rim along the lit left edge. */
export function Rim({ d }: { d: string }) {
  return <path d={d} className="fill-brass/70" />;
}

/** The one cream highlight each character gets. */
export function Glint({ d }: { d: string }) {
  return <path d={d} className="fill-paper/70" />;
}

/** Whites (collars, pearls) stay below the glint so it remains the brightest spot. */
export function Cream({ d }: { d: string }) {
  return <path d={d} className="fill-paper-muted stroke-ink-950/50" strokeWidth="0.4" />;
}

/** Hair and fur: the silhouette in the character hue, toned down so it reads against the face. */
export function Toned({ d }: { d: string }) {
  return (
    <>
      <path d={d} />
      <Shade d={d} />
    </>
  );
}

const BASE = (
  <>
    <path d="M5 64C5 53 12 47.5 23 46H41C52 47.5 59 53 59 64Z" />
    <rect x="27" y="34" width="10" height="14" />
    <Form d="M27 36H34V43.6C31 44.4 29 44 27 42.8Z" />
    <ellipse cx="32" cy="28" rx="10" ry="12" />
  </>
);

const LIGHT = (
  <>
    <Form d="M34 16.24C32.4 21 32.4 34 34 39.76A10 12 0 0 0 34 16.24Z" />
    <Form d="M34 39.76A10 12 0 0 0 37 38.39V46H41C52 47.5 59 53 59 64H39.5C38.6 56 36.8 50 34 46Z" />
    <Rim d="M24 20.8A10 12 0 0 0 24 35.2C22.9 31 22.9 25 24 20.8Z" />
    <Rim d="M23 46C12 47.5 5 53 5 64H6.3C6.6 54.4 13.2 48.8 23.4 47.2Z" />
  </>
);

/** Shared bust lit from the upper left. `wear` sits under the light, `top` (hair, hats) above it. */
export function Portrait({ wear, top }: { wear?: ReactNode; top: ReactNode }) {
  return (
    <>
      {BASE}
      {wear}
      {LIGHT}
      {top}
    </>
  );
}

export const LAPELS = <Shade d="M27 46L22 50L32 63ZM37 46L42 50L32 63Z" />;

export const VEIL_NET =
  'M38 17L42 21M34 17L42 25M30 17L42 29M26 17L38 29M22 17L34 29M22 21L30 29M22 25L26 29' +
  'M22 21L26 17M22 25L30 17M22 29L34 17M26 29L38 17M30 29L42 17M34 29L42 21M38 29L42 25';

const round = (v: number) => Math.round(v * 100) / 100;

type StrandProps = { top: number; width: number; drop: number; count: number; r: number };

/** A U-shaped string of pearls hanging from `top`, centred on the neck. */
export function PearlStrand({ top, width, drop, count, r }: StrandProps) {
  return (
    <g className="fill-paper-muted stroke-ink-950/50" strokeWidth="0.4">
      {Array.from({ length: count }, (_, i) => {
        const t = -Math.PI / 2 + (i * Math.PI) / (count - 1);
        return (
          <circle
            key={i}
            cx={round(32 + width * Math.sin(t))}
            cy={round(top + drop * Math.cos(t))}
            r={r}
          />
        );
      })}
    </g>
  );
}
