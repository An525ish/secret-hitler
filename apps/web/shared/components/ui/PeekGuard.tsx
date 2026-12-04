'use client';

import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Eye } from 'lucide-react';
import { cn } from '../../utils/cn';

type Props = {
  /** What is hidden, e.g. "your role". Rendered as "Hold to see your role". */
  subject: string;
  children: ReactNode;
  className?: string;
};

const isActivationKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

/**
 * Secret content is only mounted while the user holds. Releasing, switching apps or losing
 * focus hides it again, so a glance over the shoulder or a screenshot later shows nothing.
 */
export function PeekGuard({ subject, children, className }: Props) {
  const [revealed, setRevealed] = useState(false);
  const contentId = useId();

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

  const hide = () => setRevealed(false);

  return (
    <div className={cn('@container relative', className)}>
      <div id={contentId} aria-live="polite" className="size-full">
        {revealed && children}
      </div>
      <button
        type="button"
        aria-expanded={revealed}
        aria-controls={contentId}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setRevealed(true);
        }}
        onPointerUp={hide}
        onPointerCancel={hide}
        onBlur={hide}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!isActivationKey(e)) return;
          e.preventDefault();
          setRevealed(true);
        }}
        onKeyUp={(e) => (isActivationKey(e) || e.key === 'Escape') && hide()}
        className={cn(
          'no-callout absolute inset-0 flex touch-none flex-col items-center justify-center gap-2 rounded-card',
          revealed
            ? 'bg-transparent'
            : 'surface-back border-2 text-paper-muted transition-colors active:text-paper',
        )}
      >
        {revealed ? (
          <span className="sr-only">Release to hide {subject}</span>
        ) : (
          <>
            <Eye aria-hidden className="size-6 @[9rem]:size-8" />
            <span className="px-1 text-center font-display text-sm leading-tight font-bold tracking-wide uppercase @[9rem]:text-lg">
              Hold to see {subject}
            </span>
          </>
        )}
      </button>
    </div>
  );
}
