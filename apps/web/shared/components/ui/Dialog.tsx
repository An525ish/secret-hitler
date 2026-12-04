'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Decorative header above the title (an icon medallion). */
  art?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/**
 * Native <dialog> opened with showModal(): the browser gives us the focus trap, inert
 * background, Escape handling and focus restore for free.
 */
export function Dialog({ open, onClose, title, description, art, children, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        'm-auto w-[min(100%-2rem,28rem)] rounded-sheet border border-ink-700 bg-ink-900 p-6 text-paper shadow-sheet',
        className,
      )}
    >
      {art}
      <h2 id={titleId} className="font-display text-2xl font-bold tracking-wide uppercase">
        {title}
      </h2>
      {description && (
        <p id={descriptionId} className="mt-2 text-paper-muted">
          {description}
        </p>
      )}
      {children && <div className="mt-6">{children}</div>}
    </dialog>
  );
}
