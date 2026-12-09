'use client';

import { Check } from 'lucide-react';
import type { Vote } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { useCardGesture } from '../../hooks/useCardGesture';
import { BALLOT_LABEL } from '../../utils/primary';

const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

/** On top of `ballot-lie`'s tilt: the raised one grows a little, the other dims where it lies. */
const LOOK = {
  idle: 'duration-220 ease-spring',
  raised: 'scale-103 duration-220 ease-spring',
  other: 'scale-96 opacity-55 duration-220 ease-spring',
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

/** A deco frame with stepped corners, `i` in from the edge of a 100 × 140 card, notched `n`. */
const frame = (i: number, n: number) =>
  `M${i + n} ${i}H${100 - i - n}V${i + n}H${100 - i}V${140 - i - n}H${100 - i - n}V${140 - i}` +
  `H${i + n}V${140 - i - n}H${i}V${i + n}H${i + n}Z`;

/** The engraving: a double stepped rule, a crown over the word, a rule under it, the seal. */
function Engraving() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 140"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      className="absolute inset-0 size-full text-(--ballot-rule)"
    >
      <path vectorEffect="non-scaling-stroke" strokeWidth={1.25} d={frame(6, 5)} />
      <path vectorEffect="non-scaling-stroke" strokeWidth={0.75} opacity={0.5} d={frame(10, 4)} />
      <g fill="currentColor" stroke="none">
        <path d="M35 27v-3h6v-3h6v-3h6v3h6v3h6v3z" />
        <path d="M50 90.5l3.5 3.5-3.5 3.5-3.5-3.5z" />
        <path d="M50 111l3 3-3 3-3-3z" />
      </g>
      <path vectorEffect="non-scaling-stroke" d="M22 94h22M56 94h22" />
      <circle vectorEffect="non-scaling-stroke" cx={50} cy={114} r={9} />
      <circle vectorEffect="non-scaling-stroke" cx={50} cy={114} r={6} opacity={0.5} />
    </svg>
  );
}

/**
 * The printed ballot: Ja! in ink on cream paper, Nein in ivory on charcoal, the word in a
 * stepped deco rule under a small crown, over a seal. A 5:7 card that scales with its size
 * container. `mini` (a slip a few rem wide, like the player record's) is just the word in one
 * thin rule.
 */
export function BallotFace({ vote, mini = false }: { vote: Vote; mini?: boolean }) {
  const ja = vote === 'ja';
  const word = ja ? 'JA!' : 'NEIN';
  const surface = ja ? 'ballot-paper' : 'ballot-charcoal';

  if (mini) {
    return (
      <span
        className={cn('relative grid size-full place-items-center rounded-[0.1875rem]', surface)}
      >
        <span
          aria-hidden
          className="absolute inset-0.5 rounded-[0.0625rem] border border-current opacity-30"
        />
        <span
          aria-hidden
          className="font-display text-[length:min(30cqw,44cqh)] leading-[0.85] font-black tracking-[0.04em]"
        >
          {word}
        </span>
      </span>
    );
  }

  return (
    <span className={cn('relative block size-full rounded-card', surface)}>
      <Engraving />
      <span
        aria-hidden
        className="absolute inset-x-0 top-[21%] grid h-[44%] place-items-center font-display text-[length:min(31cqw,22cqh)] leading-none font-black tracking-[0.03em] [text-shadow:var(--ballot-emboss)]"
      >
        {word}
      </span>
    </span>
  );
}

/**
 * One ballot as a radio, lying back on the tray. Tap or press picks it and it stands up toward
 * you in a brass ring with a check stamp on its corner; the other stays down, dimmed. A swipe up
 * casts it.
 */
export function Ballot({ vote, look, focusable, onChoose, onCast, onArrow, buttonRef }: Props) {
  // Pressing a ballot raises it too, so a slow tap or a press-then-flick still picks it.
  const { offset, handlers } = useCardGesture({
    onTap: onChoose,
    onHoldStart: onChoose,
    onSwipeUp: onCast,
  });
  const raised = look === 'raised' || look === 'cast';

  return (
    <button
      ref={buttonRef}
      type="button"
      role="radio"
      aria-checked={raised}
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
        'no-callout block h-(--ballot-h) w-(--ballot-w) shrink-0 touch-none rounded-card perspective-[40rem] select-none [container-type:size] focus-visible:outline-none active:scale-97',
        offset === 0 && 'transition-[translate,scale] duration-150 ease-spring',
      )}
    >
      <span
        data-raised={raised || undefined}
        className={cn(
          'relative block size-full ballot-lie transition-[rotate,translate,scale,opacity]',
          LOOK[look],
        )}
      >
        <BallotFace vote={vote} />
        {raised && (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-card glow-brass transition-opacity duration-180 starting:opacity-0"
            />
            <span
              aria-hidden
              className="absolute -top-[6cqw] -right-[6cqw] grid size-[clamp(1.25rem,26cqw,2.25rem)] rotate-8 place-items-center rounded-full text-ink-950 shadow-card foil-surface transition-[scale,opacity] duration-180 ease-spring starting:scale-50 starting:opacity-0"
            >
              <Check strokeWidth={3.5} className="size-[58%]" />
            </span>
          </>
        )}
      </span>
    </button>
  );
}
