'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { dragOffset, isSwipeUp } from '../utils/swipe';

/** Pressed this long without moving, a press is a hold. Anything shorter and stiller is a tap. */
const HOLD_AFTER_MS = 200;
const TAP_SLOP_PX = 8;

export type CardGestureHandlers = {
  /** A tap, or Enter / Space on the focused element (its click). */
  onTap?: () => void;
  onHoldStart?: () => void;
  /** The hold ended: release, cancel or swipe. Runs before `onSwipeUp`. */
  onHoldEnd?: () => void;
  /** An upward flick, from rest or at the end of a hold. */
  onSwipeUp?: () => void;
};

type Press = { id: number; x: number; y: number; moved: boolean; held: boolean };

/**
 * Tap, hold and swipe up on one card or ballot. Spread `handlers` on a button: taps arrive
 * through its click, so keyboard activation counts as a tap too, while the click that follows
 * a hold or a drag is swallowed. `offset` is how far the card follows the finger up, in px.
 */
export function useCardGesture({ onTap, onHoldStart, onHoldEnd, onSwipeUp }: CardGestureHandlers) {
  const press = useRef<Press | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const skipClick = useRef(false);
  const [held, setHeld] = useState(false);
  const [offset, setOffset] = useState(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const release = (): Press | null => {
    clearTimeout(timer.current);
    const ended = press.current;
    press.current = null;
    setOffset(0);
    if (ended?.held) {
      setHeld(false);
      onHoldEnd?.();
    }
    return ended;
  };

  return {
    held,
    offset,
    handlers: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (e.button !== 0 || press.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        skipClick.current = false;
        press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, held: false };
        timer.current = setTimeout(() => {
          const current = press.current;
          if (!current || current.moved) return;
          current.held = true;
          setHeld(true);
          onHoldStart?.();
        }, HOLD_AFTER_MS);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const current = press.current;
        if (current?.id !== e.pointerId) return;
        const dy = e.clientY - current.y;
        if (!current.moved && Math.hypot(e.clientX - current.x, dy) >= TAP_SLOP_PX) {
          current.moved = true;
          if (!current.held) clearTimeout(timer.current);
        }
        if (current.moved) setOffset(dragOffset(dy));
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        if (press.current?.id !== e.pointerId) return;
        const ended = release();
        if (!ended) return;
        skipClick.current = ended.moved || ended.held;
        if (isSwipeUp(e.clientX - ended.x, e.clientY - ended.y)) onSwipeUp?.();
      },
      onPointerCancel: (e: PointerEvent<HTMLElement>) => {
        if (press.current?.id !== e.pointerId) return;
        release();
        skipClick.current = true;
      },
      onClick: (e: MouseEvent<HTMLElement>) => {
        // Keyboard clicks have `detail` 0 and always count.
        if (skipClick.current && e.detail > 0) return;
        onTap?.();
      },
    },
  };
}
