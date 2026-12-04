import type { CSSProperties } from 'react';
import { avatarHue, initials } from '../../utils/avatar';
import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'size-8 text-sm',
  md: 'size-12 text-lg',
  lg: 'size-16 text-2xl',
  /** Scales with the nearest size container (the game table). */
  fluid: 'size-[clamp(1.75rem,12cqmin,5.5rem)] text-[clamp(0.875rem,5cqmin,2.25rem)]',
} as const;

type Props = {
  name: string;
  avatar: number;
  size?: keyof typeof SIZES;
  dead?: boolean;
  className?: string;
};

/** Decorative: the player's name is always rendered next to it, so it carries no label. */
export function Avatar({ name, avatar, size = 'md', dead = false, className }: Props) {
  return (
    <span
      aria-hidden
      style={{ '--avatar-hue': avatarHue(avatar) } as CSSProperties}
      className={cn(
        'avatar-fill relative inline-flex shrink-0 items-center justify-center rounded-pill font-display font-bold text-paper',
        dead && 'opacity-50 grayscale',
        SIZES[size],
        className,
      )}
    >
      {initials(name)}
      {dead && (
        <span className="absolute inset-x-0 top-1/2 h-0.5 -rotate-45 rounded-pill bg-paper" />
      )}
    </span>
  );
}
