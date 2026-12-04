import type { ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import type { Party, Policy, Role, Vote } from '@secret-hitler/core';
import { ROLE_META } from '../../constants/game';
import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'w-14 text-xs [--icon:1.25rem]',
  md: 'w-24 text-sm [--icon:2rem]',
  lg: 'w-40 text-lg [--icon:3.5rem]',
} as const;

export type CardSize = keyof typeof SIZES;

type FrameProps = {
  size: CardSize;
  surface: string;
  className?: string | undefined;
  children: ReactNode;
};

function Frame({ size, surface, className, children }: FrameProps) {
  return (
    <div
      className={cn(
        'flex aspect-5/7 flex-col items-center justify-center gap-[8%] rounded-card border-2 p-[8%] text-paper shadow-card',
        surface,
        SIZES[size],
        className,
      )}
    >
      {children}
    </div>
  );
}

function Face({ role, caption }: { role: Role; caption: string }) {
  const { label, icon: Icon } = ROLE_META[role];
  return (
    <>
      <Icon aria-hidden strokeWidth={1.75} className="size-(--icon)" />
      <span className="font-display leading-none font-black tracking-wider uppercase">{label}</span>
      <span className="sr-only">{caption}</span>
    </>
  );
}

type PolicyCardProps = {
  /** null renders the card back (an unknown or face-down policy). */
  policy: Policy | null;
  size?: CardSize;
  /** Flip to the back without unmounting, so a reveal can animate. */
  faceDown?: boolean;
  className?: string;
};

export function PolicyCard({ policy, size = 'md', faceDown = false, className }: PolicyCardProps) {
  const showBack = faceDown || policy === null;
  return (
    <div
      role="img"
      aria-label={showBack ? 'Face-down policy' : `${ROLE_META[policy].label} policy`}
      className={cn('perspective-normal', className)}
    >
      <div
        className={cn(
          'grid transition-transform duration-500 ease-spring transform-3d *:col-start-1 *:row-start-1 *:backface-hidden',
          showBack && 'rotate-y-180',
        )}
      >
        <Frame size={size} surface={policy ? ROLE_META[policy].surface : 'surface-back'}>
          {policy && <Face role={policy} caption="policy" />}
        </Frame>
        <Frame size={size} surface="surface-back" className="rotate-y-180">
          <span aria-hidden className="font-display text-(length:--icon) font-black text-brass">
            ?
          </span>
        </Frame>
      </div>
    </div>
  );
}

/**
 * Mounts face down, then flips face up once via `@starting-style`: no JS timers. Cards
 * sharing a `delayMs` flip together. Reduced motion shows the face immediately.
 */
export function FlipIn({
  children,
  size = 'md',
  delayMs = 0,
}: {
  children: ReactNode;
  size?: CardSize;
  delayMs?: number;
}) {
  return (
    <div className="perspective-normal">
      <div
        style={{ transitionDelay: `${delayMs}ms` }}
        className="grid transition-transform duration-700 ease-spring transform-3d *:col-start-1 *:row-start-1 *:backface-hidden starting:rotate-y-180"
      >
        {children}
        <Frame size={size} surface="surface-back" className="rotate-y-180">
          <span aria-hidden className="font-display text-(length:--icon) font-black text-brass">
            ?
          </span>
        </Frame>
      </div>
    </div>
  );
}

export function RoleCard({ role, size = 'lg' }: { role: Role; size?: CardSize }) {
  const party: Party = role === 'liberal' ? 'liberal' : 'fascist';
  return (
    <div role="img" aria-label={`Your role: ${ROLE_META[role].label}`}>
      <Frame size={size} surface={ROLE_META[role].surface}>
        <Face role={role} caption="role" />
        {role === 'hitler' && (
          <span className="text-center text-[0.8em] font-medium opacity-90">
            {ROLE_META[party].label} party
          </span>
        )}
      </Frame>
    </div>
  );
}

/** Party membership card: what an investigation reveals. Hitler shows as Fascist. */
export function PartyCard({ party, size = 'md' }: { party: Party; size?: CardSize }) {
  return (
    <div role="img" aria-label={`Party membership: ${ROLE_META[party].label}`}>
      <Frame size={size} surface={ROLE_META[party].surface}>
        <Face role={party} caption="party membership" />
        <span className="text-[0.8em] font-medium opacity-90">Party</span>
      </Frame>
    </div>
  );
}

export function VoteCard({ vote, size = 'md' }: { vote: Vote; size?: CardSize }) {
  const ja = vote === 'ja';
  const Icon = ja ? Check : X;
  return (
    <div role="img" aria-label={ja ? 'Ja' : 'Nein'}>
      <Frame
        size={size}
        surface={ja ? 'border-ink-950 bg-paper text-ink-950!' : 'border-paper-muted bg-ink-950'}
      >
        <Icon aria-hidden strokeWidth={3} className="size-(--icon)" />
        <span aria-hidden className="font-display leading-none font-black tracking-wider">
          {ja ? 'JA!' : 'NEIN'}
        </span>
      </Frame>
    </div>
  );
}
