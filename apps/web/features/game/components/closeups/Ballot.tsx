'use client';

import { Check } from 'lucide-react';
import type { Vote } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { useCardGesture } from '../../hooks/useCardGesture';
import { BALLOT_LABEL } from '../../utils/primary';

const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

/** The rise sits on the inner wrapper; the button's own translate follows the finger. */
const LOOK = {
  idle: 'duration-180 ease-spring',
  chosen: '-translate-y-[6%] scale-103 duration-180 ease-spring',
  other: 'translate-y-[3%] scale-94 opacity-50 duration-180 ease-spring',
  cast: '-translate-y-[120%] opacity-0 duration-250 ease-in',
} as const;

export type BallotLook = keyof typeof LOOK;

type Props = {
  vote: Vote;
  look: BallotLook;
  focusable: boolean;
  onChoose: () => void;
  onCast: () => void;
  onArrow: () => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
};

/**
 * The printed slip: Ja! in black on cream paper, Nein in ivory on charcoal, inside a double
 * printed rule. The word scales with the slip, which must be a size container. `mini` (a slip
 * a few rem wide, like the player record's) keeps one thin rule and drops the underline.
 */
export function BallotFace({ vote, mini = false }: { vote: Vote; mini?: boolean }) {
  const ja = vote === 'ja';
  return (
    <span
      className={cn(
        'relative grid size-full place-items-center',
        mini ? 'rounded-[0.1875rem]' : 'rounded-card',
        ja ? 'ballot-paper' : 'ballot-charcoal',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute border-current',
          mini
            ? 'inset-0.5 rounded-[0.0625rem] border opacity-30'
            : 'inset-[max(0.3125rem,4cqmin)] rounded-[0.5rem] border-3 border-double opacity-35',
        )}
      />
      <span aria-hidden className="flex flex-col items-center gap-[4cqh]">
        <span className="font-display text-[length:min(30cqw,44cqh)] leading-[0.85] font-black tracking-[0.04em]">
          {ja ? 'JA!' : 'NEIN'}
        </span>
        {!mini && (
          <span className="h-[max(1px,1.5cqh)] w-[34cqw] rounded-pill bg-current opacity-50" />
        )}
      </span>
    </span>
  );
}

/**
 * One ballot as a radio. Tap or press picks it, a swipe up casts it. Picked, it lifts in a
 * brass edge with a check stamp on its corner while the other recedes.
 */
export function Ballot({ vote, look, focusable, onChoose, onCast, onArrow, buttonRef }: Props) {
  // Pressing a ballot lifts it too, so a slow tap or a press-then-flick still picks it.
  const { offset, handlers } = useCardGesture({
    onTap: onChoose,
    onHoldStart: onChoose,
    onSwipeUp: onCast,
  });
  const chosen = look === 'chosen' || look === 'cast';

  return (
    <button
      ref={buttonRef}
      type="button"
      role="radio"
      aria-checked={chosen}
      aria-label={BALLOT_LABEL[vote]}
      tabIndex={focusable ? 0 : -1}
      onKeyDown={(e) => {
        if (!ARROWS.has(e.key)) return;
        e.preventDefault();
        onArrow();
      }}
      {...handlers}
      style={{ translate: `0 ${offset}px` }}
      className={cn(
        'no-callout block h-(--ballot-h) w-full touch-none rounded-card select-none [container-type:size] active:scale-97',
        offset === 0 && 'transition-[translate,scale] duration-150 ease-spring',
      )}
    >
      <span
        className={cn('relative block size-full transition-[translate,scale,opacity]', LOOK[look])}
      >
        <BallotFace vote={vote} />
        {chosen && (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-card glow-brass transition-opacity duration-180 starting:opacity-0"
            />
            <span
              aria-hidden
              className="absolute top-[max(0.375rem,7cqmin)] right-[max(0.375rem,7cqmin)] grid size-[clamp(1.25rem,22cqmin,2.25rem)] rotate-8 place-items-center rounded-full text-ink-950 shadow-card foil-surface transition-[scale,opacity] duration-180 ease-spring starting:scale-50 starting:opacity-0"
            >
              <Check strokeWidth={3.5} className="size-[58%]" />
            </span>
          </>
        )}
      </span>
    </button>
  );
}
