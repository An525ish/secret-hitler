import type { LucideIcon } from 'lucide-react';
import {
  Ban,
  Bird,
  Check,
  Crown,
  Gavel,
  Landmark,
  Skull,
  Star,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { cn } from '../../utils/cn';

const BADGES = {
  president: { label: 'President', icon: Landmark, tone: 'bg-brass text-ink-950' },
  chancellor: { label: 'Chancellor', icon: Gavel, tone: 'bg-paper text-ink-950' },
  termLimited: { label: 'Term-limited', icon: Ban, tone: 'border border-ink-600 text-paper-muted' },
  voted: { label: 'Voted', icon: Check, tone: 'bg-success text-ink-950' },
  dead: { label: 'Dead', icon: Skull, tone: 'border border-ink-600 text-paper-muted' },
  host: { label: 'Host', icon: Star, tone: 'border border-brass text-brass' },
  away: { label: 'Away', icon: WifiOff, tone: 'border border-fascist text-fascist' },
  hitler: { label: 'Hitler', icon: Crown, tone: 'surface-hitler border text-paper' },
  liberal: { label: 'Liberal', icon: Bird, tone: 'surface-liberal border text-paper' },
  fascist: { label: 'Fascist', icon: Skull, tone: 'surface-fascist border text-paper' },
  you: { label: 'You', icon: User, tone: 'border border-paper-muted text-paper' },
  ja: { label: 'Ja!', icon: Check, tone: 'bg-paper text-ink-950' },
  nein: { label: 'Nein', icon: X, tone: 'border border-paper-muted bg-ink-950 text-paper' },
} satisfies Record<string, { label: string; icon: LucideIcon; tone: string }>;

export type BadgeKind = keyof typeof BADGES;

export function Badge({ kind, className }: { kind: BadgeKind; className?: string }) {
  const { label, icon: Icon, tone } = BADGES[kind];
  return (
    <span
      className={cn(
        'inline-flex max-w-full min-w-0 items-center gap-1 rounded-pill px-2 py-0.5 text-badge font-semibold whitespace-nowrap',
        tone,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.5} />
      <span className="truncate">{label}</span>
    </span>
  );
}
