'use client';

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Decorative header under the title plate (an icon medallion). */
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

/**
 * The lacquer sheet of the role and menu sheets: the title engraved in the crown's plate, a
 * bottom sheet on phones with its actions in the thumb zone, a centred card `--sheet-w` wide
 * (28rem) from 40rem. Its own side and foot padding is the edge a tap never closes it from.
 */
const SHEET = cn(
  'record-sheet dialog-sheet m-auto flex-col overflow-hidden text-paper open:flex',
  'backdrop:[backdrop-filter:none]',
  'w-full max-w-full max-h-[calc(100dvh-env(safe-area-inset-top)-1rem)] max-sm:mb-0',
  'px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]',
  'sm:w-[min(100%-2rem,var(--sheet-w,28rem))]',
);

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
      className={cn(bare ? 'm-auto border-0 bg-transparent p-0 text-paper' : SHEET, className)}
    >
      <h2 id={titleId} className={bare ? 'sr-only' : '-mx-5 shrink-0 tray-title'}>
        {bare ? title : <span>{title}</span>}
      </h2>
      {art}
      {description && (
        <p
          id={descriptionId}
          className={bare ? 'sr-only' : 'pt-2 text-center text-pretty text-paper-muted'}
        >
          {description}
        </p>
      )}
      {children &&
        (bare ? (
          children
        ) : (
          <div className="-mx-5 min-h-0 overflow-y-auto overscroll-contain px-5 pt-5 pb-1">
            {children}
          </div>
        ))}
    </dialog>
  );
}
