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

/*
 * The arms share the figure's hue and start inside its shoulder line (the torso's edge runs
 * 19.4 24.3, 11.2 27.6, 8.9 31 here), so each sleeve grows out of the body. Shade marks the
 * inside of the arm and the cuff; the hands are bare.
 */

/** The left arm at rest: upper arm down the side, elbow at the desk, forearm on the desk top. */
const ARM =
  'M17.6 24.8Q10.8 25.4 8.7 29.2L8.2 32.6Q8.2 34.4 10 34.4L16 34.2V31.4L12.8 31Q13 29.6 13.8 28.4Q15.2 26.4 17.6 24.8Z';
const ARM_SHADE = 'M13.8 28.4Q13 29.6 12.8 31L16 31.4V32.2L12 31.8Q12 29.8 13.8 28.4Z';
const HAND = 'M15.6 31.4Q19.8 30.8 20.6 32.6Q20.5 34.3 15.8 34.3Z';
const CUFF = 'M16 31.4V34.2';
const KNUCKLES = 'M17.2 31.8Q18.8 31.5 19.6 32.2';

/** The right arm up: elbow propped on the desk, forearm upright, the hand holding the ballot. */
const RAISED_ARM =
  'M32.4 24.9Q39.4 25.6 41.4 28.6L43.2 29.6L43 23L46.6 22.6L47.2 30.4Q47.4 32.6 45.4 32.6L41 32Q38.4 31.6 37 30Q35 27 32.4 24.9Z';
const RAISED_SHADE = 'M41.4 28.6L43.2 29.6L43 23L44.2 22.9L44.4 30.6L41.6 30.2Z';
const RAISED_HAND = 'M42.8 23.2Q42.4 19.4 44.8 19Q47.2 19 47 22.9Z';
const RAISED_CUFF = 'M42.9 23.1L46.7 22.7';

function Limb({ d, shade, hand, cuff }: { d: string; shade: string; hand: string; cuff: string }) {
  return (
    <>
      <path d={d} />
      <path d={shade} className="fill-ink-950/35" />
      <path d={hand} />
      <path d={cuff} className="fill-none stroke-ink-950/45" strokeWidth="0.5" />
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
          <path
            className="fill-paper/10"
            d="M10 9.4Q10 3.4 16 3.2H34Q37 3.3 38.4 5H16.6Q11.6 5.2 11.2 10.4Z"
          />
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
          <Limb d={ARM} shade={ARM_SHADE} hand={HAND} cuff={CUFF} />
          <path d={KNUCKLES} className="fill-none stroke-paper/50" strokeWidth="0.5" />
        </symbol>
        <symbol id={ID.rest} viewBox="0 0 50 35">
          <use href={`#${ID.arm}`} />
          <use href={`#${ID.arm}`} transform="matrix(-1 0 0 1 50 0)" />
        </symbol>
        <symbol id={ID.raised} viewBox="0 0 50 35">
          <use href={`#${ID.arm}`} />
          <Limb d={RAISED_ARM} shade={RAISED_SHADE} hand={RAISED_HAND} cuff={RAISED_CUFF} />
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
