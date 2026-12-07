import { useId, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import type { Party, Policy, Role, Vote } from '@secret-hitler/core';
import { CARD, PolicyArtDefs, PolicyBackArt, PolicyFaceArt, type CardDetail } from '../art';
import { ROLE_META } from '../../constants/game';
import { cn } from '../../utils/cn';

const SIZES = {
  xs: 'w-7 text-[0.5rem] [--icon:0.75rem]',
  sm: 'w-14 text-xs [--icon:1.25rem]',
  md: 'w-24 text-sm [--icon:2rem]',
  lg: 'w-40 text-lg [--icon:3.5rem]',
  /** Width from the caller's `--card-w`; type and emblem scale with it. Looks like `md` at 6rem. */
  fluid:
    'w-[var(--card-w,6rem)] text-[length:calc(var(--card-w,6rem)*7/48)] [--icon:calc(var(--card-w,6rem)/3)]',
} as const;

export type CardSize = keyof typeof SIZES;

const RIM: Record<CardSize, string> = {
  xs: 'rounded-sm border',
  sm: 'rounded-card border',
  md: 'rounded-card border-2',
  lg: 'rounded-card border-2',
  fluid: 'rounded-card border-2',
};

/** Small cards show only the emblem and label: no seal ring, no inner rule, no caption. */
function isCompact(size: CardSize) {
  return size === 'xs' || size === 'sm';
}

type FrameProps = {
  size: CardSize;
  surface: string;
  className?: string | undefined;
  children?: ReactNode;
};

/** The role, party and ballot cards' frame. Policy cards draw their own (`CardArt`). */
function Frame({ size, surface, className, children }: FrameProps) {
  return (
    <div
      className={cn(
        'relative flex aspect-5/7 flex-col items-center justify-center gap-[7%] p-[10%] text-paper shadow-card',
        RIM[size],
        surface,
        SIZES[size],
        className,
      )}
    >
      {!isCompact(size) && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-[5%] rounded-[calc(var(--radius-card)*0.6)] border border-brass/45"
        />
      )}
      {children}
    </div>
  );
}

/** A mark in a brass seal ring; compact cards show the bare mark. */
function Seal({ size, children }: { size: CardSize; children: ReactNode }) {
  if (isCompact(size)) return children;
  return <span className="seal-ring size-[calc(var(--icon)*1.45)] shrink-0">{children}</span>;
}

function Label({
  size,
  className,
  children,
}: {
  size: CardSize;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'font-display leading-none font-black uppercase',
        size === 'xs' ? 'tracking-normal' : 'tracking-wider',
        className,
      )}
    >
      {children}
    </span>
  );
}

function Face({ role, size, caption }: { role: Role; size: CardSize; caption: string }) {
  const { label, icon: Icon } = ROLE_META[role];
  return (
    <>
      <Seal size={size}>
        <Icon className="size-(--icon)" />
      </Seal>
      <Label size={size}>{label}</Label>
      <span className="sr-only">{caption}</span>
    </>
  );
}

/** A small Bodoni line between two hairlines, under the card's name. */
function Caption({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-[0.35em] font-headline text-[0.6em] leading-none tracking-[0.12em] whitespace-nowrap uppercase italic opacity-90">
      <span aria-hidden className="h-px w-[1em] bg-current opacity-50" />
      {children}
      <span aria-hidden className="h-px w-[1em] bg-current opacity-50" />
    </span>
  );
}

/**
 * A policy card drawn from the shared art (`PolicyFaceArt`, `PolicyBackArt`): one SVG in the
 * card's box, full detail from `sm` up and the mini drawing at `xs`.
 */
function CardArt({
  size,
  className,
  draw,
}: {
  size: CardSize;
  className?: string | undefined;
  draw: (p: string, detail: CardDetail) => ReactNode;
}) {
  const p = `card-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div
      className={cn(
        'relative aspect-5/7 overflow-hidden shadow-card',
        size === 'xs' ? 'rounded-sm' : 'rounded-card',
        SIZES[size],
        className,
      )}
    >
      <svg
        aria-hidden
        viewBox={`0 0 ${CARD.width} ${CARD.height}`}
        className="absolute inset-0 size-full"
      >
        <PolicyArtDefs p={p} />
        {draw(p, size === 'xs' ? 'mini' : 'full')}
      </svg>
    </div>
  );
}

/** Black lacquer under brass rays and a foil diamond, matching the backs on the table. */
function Back({ size, className }: { size: CardSize; className?: string }) {
  return (
    <CardArt
      size={size}
      className={className}
      draw={(p, d) => <PolicyBackArt p={p} detail={d} />}
    />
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
        {policy ? (
          <CardArt
            size={size}
            draw={(p, d) => <PolicyFaceArt p={p} policy={policy} detail={d} />}
          />
        ) : (
          <Back size={size} />
        )}
        <Back size={size} className="rotate-y-180" />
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
        <Back size={size} className="rotate-y-180" />
      </div>
    </div>
  );
}

type RoleCardProps = {
  role: Role;
  size?: CardSize;
  /** What screen readers hear, for a card that isn't yours: "Dee was Liberal". */
  label?: string | undefined;
};

export function RoleCard({ role, size = 'lg', label }: RoleCardProps) {
  return (
    <div role="img" aria-label={label ?? `Your role: ${ROLE_META[role].label}`}>
      <Frame size={size} surface={ROLE_META[role].surface}>
        <Face role={role} size={size} caption="role" />
        {!isCompact(size) && (
          <Caption>{role === 'hitler' ? 'Fascist party' : 'Secret role'}</Caption>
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
        <Face role={party} size={size} caption="party membership" />
        {!isCompact(size) && <Caption>Party</Caption>}
      </Frame>
    </div>
  );
}

/** Ja! is ivory marble with a check, Nein black lacquer with a cross: never told by color alone. */
export function VoteCard({ vote, size = 'md' }: { vote: Vote; size?: CardSize }) {
  const ja = vote === 'ja';
  const Icon = ja ? Check : X;
  return (
    <div role="img" aria-label={ja ? 'Ja' : 'Nein'}>
      <Frame size={size} surface={ja ? 'ballot-ja text-ink-950!' : 'ballot-nein'}>
        <Seal size={size}>
          <Icon aria-hidden strokeWidth={3} className={cn('size-(--icon)', !ja && 'text-brass')} />
        </Seal>
        <Label size={size} className={cn('text-[1.15em]', !ja && 'foil')}>
          {ja ? 'JA!' : 'NEIN'}
        </Label>
        {!isCompact(size) && <Caption>Ballot</Caption>}
      </Frame>
    </div>
  );
}
