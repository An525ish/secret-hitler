'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { haptic } from '../utils/haptics';

export type HoldState = 'idle' | 'holding' | 'done';

/** How long "done" stays up, so a move the server turns down can be held again. */
const DONE_MS = 1500;

const isActivationKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

/**
 * Press and hold (pointer, or Space/Enter) for `durationMs` to confirm; letting go early
 * cancels. Spread `handlers` on the button; `state` drives its fill.
 */
export function useHold(onConfirm: () => void, durationMs: number, disabled: boolean) {
  const [state, setState] = useState<HoldState>('idle');
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const confirmRef = useRef(onConfirm);

  useEffect(() => {
    confirmRef.current = onConfirm;
  }, [onConfirm]);

  useEffect(
    () => () => {
      clearTimeout(hold.current);
      clearTimeout(settle.current);
    },
    [],
  );

  const start = () => {
    if (disabled || hold.current !== undefined || settle.current !== undefined) return;
    setState('holding');
    hold.current = setTimeout(() => {
      hold.current = undefined;
      setState('done');
      haptic('confirm');
      confirmRef.current();
      settle.current = setTimeout(() => {
        settle.current = undefined;
        setState('idle');
      }, DONE_MS);
    }, durationMs);
  };

  const cancel = () => {
    if (hold.current === undefined) return;
    clearTimeout(hold.current);
    hold.current = undefined;
    setState('idle');
  };

  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      start();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onBlur: cancel,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (!isActivationKey(e)) return;
      e.preventDefault();
      if (!e.repeat) start();
    },
    onKeyUp: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (isActivationKey(e)) cancel();
    },
  };

  return { state, handlers };
}
