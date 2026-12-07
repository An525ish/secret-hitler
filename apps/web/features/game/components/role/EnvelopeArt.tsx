import { useId } from 'react';

type Ink = 'ink-700' | 'ink-800' | 'ink-900';

/** A vertical lacquer gradient between two ink tokens, for one envelope part. */
function Shade({ id, from, to }: { id: string; from: Ink; to: Ink }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: `var(--color-${from})` }} />
        <stop offset="1" style={{ stopColor: `var(--color-${to})` }} />
      </linearGradient>
    </defs>
  );
}

const EDGE = { fill: 'none', vectorEffect: 'non-scaling-stroke' } as const;

/** The flap folded open: its inside face, standing up behind the card. */
export function FlapUp() {
  const id = useId();
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="size-full">
      <Shade id={id} from="ink-700" to="ink-900" />
      <path d="M0 36L50 0L100 36Z" fill={`url(#${id})`} />
      <path d="M0 36L50 0L100 36" {...EDGE} className="stroke-brass/45" />
    </svg>
  );
}

/** The pocket from the back: two side folds under a bottom fold, each edged in brass. */
export function Pocket() {
  const id = useId();
  return (
    <svg viewBox="0 0 100 62" preserveAspectRatio="none" className="size-full">
      <Shade id={id} from="ink-700" to="ink-800" />
      <path d="M0 0L46 33L0 62ZM100 0L54 33L100 62Z" className="fill-ink-800" />
      <path d="M0 0L46 33M100 0L54 33" {...EDGE} className="stroke-brass/30" />
      <path d="M0 62L50 25L100 62Z" fill={`url(#${id})`} />
      <path d="M0 62L50 25L100 62" {...EDGE} className="stroke-brass/50" />
    </svg>
  );
}

/** The flap shut over the mouth, its shadow cast on the folds below. */
export function FlapDown() {
  const id = useId();
  return (
    <svg viewBox="0 0 100 37" preserveAspectRatio="none" className="size-full overflow-visible">
      <Shade id={id} from="ink-700" to="ink-800" />
      <path d="M0 0H100L50 40.5Z" className="fill-ink-950/45" />
      <path d="M0 0H100L50 37Z" fill={`url(#${id})`} />
      <path d="M0 0L50 37L100 0Z" {...EDGE} className="stroke-brass/70" />
    </svg>
  );
}

/** Oxblood wax pressed with a ring and a stepped diamond: original art, no real insignia. */
export function SealFace() {
  return (
    <span className="block size-full wax-seal">
      <svg viewBox="0 0 40 40" fill="none" className="size-full">
        <circle cx="20" cy="20.7" r="13.5" strokeWidth="1" className="stroke-paper/15" />
        <circle cx="20" cy="20" r="13.5" strokeWidth="1.4" className="stroke-ink-950/40" />
        <path
          d="M20 10.5L26.5 20L20 29.5L13.5 20Z"
          strokeWidth="1.2"
          className="stroke-ink-950/40"
        />
        <path d="M20 14.5L23.5 20L20 25.5L16.5 20Z" className="fill-ink-950/35" />
        <path d="M20 15.2L22.9 20" strokeWidth="0.6" className="stroke-paper/20" />
      </svg>
    </span>
  );
}
