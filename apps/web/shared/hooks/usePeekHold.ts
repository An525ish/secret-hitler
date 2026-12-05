'use client';

import { useEffect, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

const isActivationKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

/**
 * Press-and-hold reveal for secret content. Mount the secret only while `revealed`: releasing,
 * a cancelled pointer, losing focus, switching apps or unmounting hides it again. Spread
 * `handlers` on the button that guards it, or call `show` and `hide` from your own gesture.
 */
export function usePeekHold() {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const hide = () => setRevealed(false);
    const onVisibility = () => document.hidden && hide();
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [revealed]);

  const show = () => setRevealed(true);
  const hide = () => setRevealed(false);

  return {
    revealed,
    show,
    hide,
    handlers: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        show();
      },
      onPointerUp: hide,
      onPointerCancel: hide,
      onBlur: hide,
      onContextMenu: (e: MouseEvent<HTMLElement>) => e.preventDefault(),
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        if (!isActivationKey(e)) return;
        e.preventDefault();
        show();
      },
      onKeyUp: (e: KeyboardEvent<HTMLElement>) => {
        if (isActivationKey(e) || e.key === 'Escape') hide();
      },
    },
  };
}
