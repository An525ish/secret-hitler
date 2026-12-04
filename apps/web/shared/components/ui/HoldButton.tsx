'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { haptic } from '../../utils/haptics';
import { BUTTON_BASE, BUTTON_SIZES, BUTTON_VARIANTS, type ButtonVariant } from './Button';

type Props = {
  children: ReactNode;
  onConfirm: () => void;
  variant?: Extract<ButtonVariant, 'primary' | 'danger'>;
  durationMs?: number;
  disabled?: boolean;
  className?: string;
};

const isActivationKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

/** For irreversible actions: the user must hold (pointer or Space/Enter) until the fill completes. */
export function HoldButton({
  children,
  onConfirm,
  variant = 'danger',
  durationMs = 1200,
  disabled = false,
  className,
}: Props) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const confirmRef = useRef(onConfirm);

  useEffect(() => {
    confirmRef.current = onConfirm;
  }, [onConfirm]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    if (disabled || timer.current !== undefined) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      haptic('confirm');
      confirmRef.current();
    }, durationMs);
  };

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isActivationKey(e)) return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => isActivationKey(e) && cancel()}
      className={cn(
        BUTTON_BASE,
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES.lg,
        'no-callout touch-none flex-col gap-0 leading-tight',
        className,
      )}
    >
      <span
        aria-hidden
        style={{ transitionDuration: holding ? `${durationMs}ms` : '150ms' }}
        className={cn(
          'motion-essential absolute inset-0 origin-left bg-paper/25 transition-transform ease-linear',
          holding ? 'scale-x-100' : 'scale-x-0',
        )}
      />
      <span className="relative">{children}</span>
      <span className="relative font-sans text-xs font-medium tracking-normal normal-case opacity-80">
        {holding ? 'Keep holding' : 'Hold to confirm'}
      </span>
    </button>
  );
}
