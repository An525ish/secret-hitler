'use client';

import { useId, type ReactNode } from 'react';
import { PolicyCard } from '@/shared/components/ui';
import { usePeekHold } from '@/shared/hooks/usePeekHold';
import { cn } from '@/shared/utils/cn';
import { useCardGesture } from '../../hooks/useCardGesture';

type Props = {
  /** The card's name, e.g. "Policy 1". */
  label: string;
  /** The secret side. Mounted only while held. A `fluid` card, like the back: the caller sets `--card-w`. */
  face: ReactNode;
  /** What the face shows, announced while held, e.g. "Liberal policy". */
  faceLabel: string;
  /** With `onPick` the card is a toggle button: tap or Enter picks it. */
  picked?: boolean;
  onPick?: () => void;
  /** Swipe up, from rest or mid-peek. */
  onCommit?: () => void;
  /** Drawn over the picked card, e.g. a "DISCARD" stamp. */
  tag?: ReactNode;
};

/**
 * A face-down card lying on the table. Hold it (or hold Space) and it tilts up toward you with
 * its face showing; let go and it lies back down with the face unmounted. Tap or Enter picks it,
 * swipe up commits it. Under reduced motion it stays flat and only the face swaps in.
 */
export function TiltCard({ label, face, faceLabel, picked = false, onPick, onCommit, tag }: Props) {
  const peek = usePeekHold();
  const hintId = useId();
  const { offset, handlers } = useCardGesture({
    onTap: () => onPick?.(),
    onHoldStart: peek.show,
    onHoldEnd: peek.hide,
    onSwipeUp: () => onCommit?.(),
  });

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={label}
        aria-pressed={onPick ? picked : undefined}
        aria-describedby={hintId}
        {...handlers}
        onBlur={peek.hide}
        onKeyDown={(e) => {
          // Space is the peek, so it must not also click (pick) the card.
          if (e.key === ' ') {
            e.preventDefault();
            peek.show();
          } else if (e.key === 'Escape') {
            peek.hide();
          }
        }}
        onKeyUp={(e) => {
          if (e.key !== ' ') return;
          e.preventDefault();
          peek.hide();
        }}
        style={{ translate: `0 ${offset}px` }}
        className={cn(
          'no-callout relative block touch-none rounded-card select-none focus-visible:outline-none active:scale-97',
          offset === 0 && 'transition-[translate,scale] duration-150 ease-spring',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'tilt-row relative block transition-[translate] duration-180 ease-spring',
            picked && '-translate-y-[8%] has-[[data-held]]:translate-y-0',
          )}
        >
          <span data-held={peek.revealed || undefined} className="tilt-card relative block">
            {/* Keyed apart from a policy face, so the face mounts fresh instead of flipping over. */}
            {peek.revealed ? face : <PolicyCard key="back" policy={null} size="fluid" />}
            {picked && (
              <span className="pointer-events-none absolute inset-0 rounded-card glow-brass transition-opacity duration-150 starting:opacity-0" />
            )}
          </span>
          {picked && tag && (
            <span className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
              {tag}
            </span>
          )}
        </span>
      </button>
      <span id={hintId} hidden>
        {onPick ? 'Tap to pick. Hold to look.' : 'Hold to look.'}
      </span>
      <span aria-live="polite" className="sr-only">
        {peek.revealed && faceLabel}
      </span>
    </div>
  );
}
