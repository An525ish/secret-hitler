import type { CSSProperties } from 'react';
import { characterOf } from '@/shared/utils/avatar';
import { cn } from '@/shared/utils/cn';

/**
 * Symbol ids for the seated pieces. `SeatedDefs` must be in the document once for `Chair` and
 * `Arms` to draw; repeated benches then reuse the same paths through `<use>`.
 */
const ID = {
  chair: 'seated-chair',
  arm: 'seated-arm',
  rest: 'seated-arms-rest',
  raised: 'seated-arms-raised',
} as const;

/** A forearm lying on the desk, drawn as the left one: a shaded sleeve and the bare hand. */
const SLEEVE =
  'M7 26.5Q6 29.5 7.2 33.2Q7.6 34.2 9 34.2L18.6 34Q19.4 33.9 19.4 33V32Q19.4 31.2 18.6 31.1L11 30.4Q10.4 28.4 9.6 26.6Z';
const HAND = 'M18.6 31Q22.6 30.5 23.3 32.3Q23.2 34 19 34.1Z';

/** The right arm raised, holding a ballot up beside the head. */
const RAISED_SLEEVE =
  'M38.6 27.6Q41.6 26.4 43.6 23.6L46.8 19.4Q47.6 18.2 47.3 16.6L46.4 12.4L43 12.8L43.8 16.6L41.6 19.8L38.2 24Z';
const RAISED_HAND = 'M42.6 12.9Q42.4 9.4 44.6 9Q47 9 46.8 12.5Z';

function Sleeve({ d }: { d: string }) {
  return (
    <>
      <path d={d} />
      <path d={d} className="fill-ink-950/40" />
    </>
  );
}

/**
 * The shared pieces, in a hidden zero-size SVG. Coordinates are a bench a fifth of an em wide
 * per 10 units: the chair box is 50 by 30, the arms box 50 by 35 (the desk top at y 31.5).
 */
export function SeatedDefs() {
  return (
    <svg aria-hidden="true" focusable="false" className="absolute size-0 overflow-hidden">
      <defs>
        <symbol id={ID.chair} viewBox="0 0 50 30">
          <path className="fill-ink-700" d="M7 30V8.5Q7 0.6 15 0.4H35Q43 0.6 43 8.5V30Z" />
          <path className="fill-ink-800" d="M10 30V9.4Q10 3.4 16 3.2H34Q40 3.4 40 9.4V30Z" />
          <path className="fill-paper/10" d="M10 9.4Q10 3.4 16 3.2H34Q37 3.3 38.4 5H16.6Q11.6 5.2 11.2 10.4Z" />
          <path
            className="fill-none stroke-brass/70"
            strokeWidth="0.6"
            d="M7 30V8.5Q7 0.6 15 0.4H35Q43 0.6 43 8.5V30"
          />
          <g className="fill-brass">
            {[12, 18.5, 25, 31.5, 38].map((x) => (
              <circle key={x} cx={x} cy="1.9" r="0.55" />
            ))}
          </g>
        </symbol>
        <symbol id={ID.arm} viewBox="0 0 50 35">
          <Sleeve d={SLEEVE} />
          <path d={HAND} />
          <path d="M20 31.5Q21.6 31.2 22.2 32" className="fill-none stroke-paper/50" strokeWidth="0.5" />
        </symbol>
        <symbol id={ID.rest} viewBox="0 0 50 35">
          <use href={`#${ID.arm}`} />
          <use href={`#${ID.arm}`} transform="matrix(-1 0 0 1 50 0)" />
        </symbol>
        <symbol id={ID.raised} viewBox="0 0 50 35">
          <use href={`#${ID.arm}`} />
          <Sleeve d={RAISED_SLEEVE} />
          <path d={RAISED_HAND} />
        </symbol>
      </defs>
    </svg>
  );
}

/** The high-backed chair behind a seated figure: lacquer frame, velvet panel, brass studs. */
export function Chair({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 50 30" aria-hidden="true" focusable="false" className={className}>
      <use href={`#${ID.chair}`} />
    </svg>
  );
}

type ArmsProps = {
  avatar: number;
  /** One hand up (holding a ballot), the other on the desk. */
  raised?: boolean;
  className?: string;
};

/** Forearms on the desk in the character's own hue, so they read as that person's. */
export function Arms({ avatar, raised = false, className }: ArmsProps) {
  return (
    <svg
      viewBox="0 0 50 35"
      aria-hidden="true"
      focusable="false"
      className={cn('character-ink fill-current', className)}
      style={{ '--char-hue': characterOf(avatar).hue } as CSSProperties}
    >
      <use href={`#${raised ? ID.raised : ID.rest}`} />
    </svg>
  );
}
