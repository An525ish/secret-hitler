'use client';

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Decorative header above the title (an icon medallion). */
  art?: ReactNode;
  /**
   * No panel: the caller draws the surface and the visible heading, and the title and
   * description stay for screen readers only. Children sit straight in the dialog.
   */
  bare?: boolean;
  children?: ReactNode;
  className?: string;
  /**
   * Once it has finished leaving (its exit transitions, none with reduced motion). Content shown
   * only while open should unmount here, not on `onClose`, so the sheet leaves full.
   */
  onExited?: () => void;
  /** Stays open through `closeSheets()`, for something the player must finish (the tutorial). */
  persistent?: boolean;
};

/** Asks every open sheet to close the way Escape would, so each owner's state follows. */
export function closeSheets(): void {
  const open = document.querySelectorAll<HTMLDialogElement>('dialog[open]:not([data-persistent])');
  for (const dialog of open) dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
}

/**
 * A click on the backdrop targets the <dialog> itself, but so does one on its own padding. Only
 * a point outside its box is the backdrop.
 */
function isBackdropClick(e: MouseEvent<HTMLDialogElement>): boolean {
  if (e.target !== e.currentTarget) return false;
  const r = e.currentTarget.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

/**
 * Native <dialog> opened with showModal(): the browser gives us the focus trap, inert
 * background, Escape handling and focus restore for free.
 */
export function Dialog(props: Props) {
  const { open, onClose, title, description, art, bare = false, children, className } = props;
  const { onExited, persistent } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      dialog.close();
      // A reopen cancels the exit, which rejects `finished`: stay mounted then.
      Promise.all(dialog.getAnimations().map((a) => a.finished))
        .then(() => !dialog.open && onExited?.())
        .catch(() => {});
    }
  }, [open, onExited]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      data-persistent={persistent || undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => isBackdropClick(e) && onClose()}
      className={cn(
        bare
          ? 'm-auto border-0 bg-transparent p-0 text-paper'
          : 'm-auto w-[min(100%-2rem,28rem)] rounded-sheet border border-ink-700 bg-ink-900 p-6 text-paper shadow-sheet',
        className,
      )}
    >
      {art}
      <h2
        id={titleId}
        className={bare ? 'sr-only' : 'font-display text-2xl font-bold tracking-wide uppercase'}
      >
        {title}
      </h2>
      {description && (
        <p id={descriptionId} className={bare ? 'sr-only' : 'mt-2 text-paper-muted'}>
          {description}
        </p>
      )}
      {children && (bare ? children : <div className="mt-6">{children}</div>)}
    </dialog>
  );
}
