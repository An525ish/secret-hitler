'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Fingerprint, Pointer } from 'lucide-react';
import { cn } from '../../utils/cn';
import { haptic } from '../../utils/haptics';
import type { ButtonVariant } from './Button';

type Variant = Extract<ButtonVariant, 'primary' | 'danger'>;

type Props = {
  children: ReactNode;
  onConfirm: () => void;
  variant?: Variant;
  durationMs?: number;
  disabled?: boolean;
  className?: string;
};

type HoldState = 'idle' | 'holding' | 'done';

/** How long "done" stays up, so a move the server turns down can be held again. */
const DONE_MS = 1500;

const HINT: Record<HoldState, string> = {
  idle: 'Hold to confirm',
  holding: 'Keep holding',
  done: 'Done',
};

type Colors = { label: string; icon: string; hint: string };

/** `face` is the lacquer at rest, `fill` the layer that sweeps in; each has its own type colors. */
const LOOK: Record<Variant, { face: string; rest: Colors; fill: string; lit: Colors }> = {
  primary: {
    face: 'bg-linear-to-b from-ink-800 to-ink-950 ring-brass/70',
    rest: { label: 'foil', icon: 'text-brass', hint: 'text-paper-muted' },
    fill: 'foil-surface',
    lit: { label: 'text-ink-950', icon: 'text-ink-950', hint: 'text-ink-950/75' },
  },
  danger: {
    face: 'bg-linear-to-b from-fascist-deep to-ink-950 ring-brass/55',
    rest: { label: 'text-paper', icon: 'text-fascist', hint: 'text-paper-muted' },
    fill: 'bg-linear-to-b from-hitler to-fascist-deep',
    lit: { label: 'text-paper', icon: 'text-paper', hint: 'text-paper/80' },
  },
};

/** Both sweep layers: the window slides in from the left while its content slides back. */
const SWEEP = 'motion-essential absolute inset-0 flex transition-[translate] ease-linear';

const isActivationKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

function Face({
  state,
  colors,
  children,
}: {
  state: HoldState;
  colors: Colors;
  children: ReactNode;
}) {
  const done = state === 'done';
  const Icon = done ? Check : Fingerprint;
  return (
    <span className="flex w-full min-w-0 items-center justify-center gap-3 px-5">
      <span
        aria-hidden
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-pill ring-1 ring-current/40',
          colors.icon,
        )}
      >
        <Icon
          key={done ? 'done' : 'hold'}
          strokeWidth={done ? 3 : 2}
          className="size-4.5 transition-[scale,opacity] duration-200 ease-spring starting:scale-50 starting:opacity-0"
        />
      </span>
      <span className="flex min-w-0 flex-col items-start text-left">
        <span
          className={cn(
            'max-w-full truncate font-display text-lg leading-tight font-bold tracking-wide uppercase',
            colors.label,
          )}
        >
          {children}
        </span>
        <span
          className={cn(
            'font-sans text-[0.6875rem] leading-tight font-medium tracking-[0.08em] uppercase',
            colors.hint,
          )}
        >
          {HINT[state]}
        </span>
      </span>
    </span>
  );
}

/**
 * For irreversible actions: hold (pointer, or Space/Enter) while the fill sweeps across; letting
 * go early cancels. A lacquer pill in a brass rule; the fill turns the label over as it passes,
 * then shows a check once confirmed.
 */
export function HoldButton({
  children,
  onConfirm,
  variant = 'danger',
  durationMs = 1200,
  disabled = false,
  className,
}: Props) {
  const [state, setState] = useState<HoldState>('idle');
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const confirmRef = useRef(onConfirm);
  const look = LOOK[variant];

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

  const on = state !== 'idle';
  const sweep = { transitionDuration: state === 'holding' ? `${durationMs}ms` : '150ms' };

  return (
    <button
      type="button"
      disabled={disabled}
      data-state={state}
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
        'relative isolate inline-flex min-h-14 cursor-pointer items-center justify-center overflow-hidden rounded-pill shadow-card ring-1 ring-inset no-callout touch-none',
        'transition-[scale] duration-150 active:scale-97 disabled:cursor-not-allowed disabled:active:scale-100',
        'after:pointer-events-none after:absolute after:inset-[3px] after:z-10 after:rounded-pill after:border after:border-brass/20',
        look.face,
        disabled && state !== 'done' && 'opacity-55',
        className,
      )}
    >
      <Face state={state} colors={look.rest}>
        {children}
      </Face>
      <span
        aria-hidden
        style={sweep}
        className={cn(SWEEP, 'overflow-hidden', on ? 'translate-x-0' : '-translate-x-full')}
      >
        <span
          style={sweep}
          className={cn(
            SWEEP,
            'items-center',
            look.fill,
            on ? 'translate-x-0' : 'translate-x-full',
          )}
        >
          <Face state={state} colors={look.lit}>
            {children}
          </Face>
        </span>
      </span>
    </button>
  );
}

/** Where a hold will be while nothing is picked yet: says what to pick. Not a control. */
export function HoldHint({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'flex min-h-14 min-w-0 items-center justify-center gap-2.5 rounded-pill bg-ink-900/70 px-5 text-paper-muted ring-1 ring-brass/20 ring-inset',
        className,
      )}
    >
      <Pointer aria-hidden className="size-4 shrink-0 text-brass/80" />
      <span className="min-w-0 truncate font-display text-base font-semibold tracking-[0.1em] uppercase">
        {children}
      </span>
    </p>
  );
}
