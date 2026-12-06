import type { CSSProperties } from 'react';
import { LacquerBack } from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';
import type { Orientation, Point, Rect } from '../../utils/seats';

/**
 * Inline seat vars for `seat-at`, `on-table` and `cam-label`: `--px --py --lx --ly`, or with
 * `prefix = 'from-'` the point an `on-table` object enters from.
 */
export function pointVars(
  at: Record<Orientation, Point>,
  prefix: '' | 'from-' = '',
): CSSProperties {
  return {
    [`--${prefix}px`]: at.portrait.x,
    [`--${prefix}py`]: at.portrait.y,
    [`--${prefix}lx`]: at.landscape.x,
    [`--${prefix}ly`]: at.landscape.y,
  } as CSSProperties;
}

/** Inline vars for `stage-rect`: a box in stage percent per orientation. */
export function rectVars(rect: Record<Orientation, Rect>): CSSProperties {
  const { portrait: p, landscape: l } = rect;
  return {
    '--bx-p': p.x,
    '--by-p': p.y,
    '--bw-p': p.w,
    '--bh-p': p.h,
    '--bx-l': l.x,
    '--by-l': l.y,
    '--bw-l': l.w,
    '--bh-l': l.h,
  } as CSSProperties;
}

/**
 * Inline vars for `desk-travel`: where a desk prop starts, as a stage-percent offset from its
 * bench. Null pops it in where it lies.
 */
export function travelVars(from: Record<Orientation, Point> | null): CSSProperties | undefined {
  if (!from) return undefined;
  return {
    '--dx-p': from.portrait.x,
    '--dy-p': from.portrait.y,
    '--dx-l': from.landscape.x,
    '--dy-l': from.landscape.y,
    '--enter-opacity': 1,
    '--enter-scale': 1,
  } as CSSProperties;
}

/** A loose face-down card on the floor, sized like the deck's so it visibly comes off it. */
export function CardBack({
  at,
  leaving,
  onGone,
}: {
  at: CSSProperties;
  leaving: boolean;
  onGone: () => void;
}) {
  return (
    <span
      aria-hidden
      style={at}
      onAnimationEnd={leaving ? onGone : undefined}
      className={cn('on-table pointer-events-none [--travel:600ms]', leaving && 'fade-away')}
    >
      <LacquerBack className="block w-[5.5cqmin]" />
    </span>
  );
}
