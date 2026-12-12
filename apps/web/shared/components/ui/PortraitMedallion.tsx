import type { ReactNode } from 'react';
import { Character } from '../art/Character';
import { cn } from '../../utils/cn';

type Props = {
  avatar: number;
  /** The portrait's size classes. */
  className: string;
  /** Greyed, for an executed player. */
  dim?: boolean;
  /** Laid over the portrait, centred (a rubber stamp). */
  children?: ReactNode;
};

/**
 * A sheet's portrait: the character in a foil-ringed brass medallion. Decorative: the name is
 * always written beside it.
 */
export function PortraitMedallion({ avatar, className, dim = false, children }: Props) {
  return (
    <span
      aria-hidden
      className="relative block shrink-0 rounded-full p-0.75 shadow-card foil-surface"
    >
      <span
        className={cn(
          'relative block overflow-hidden rounded-full bg-radial-[at_50%_30%] from-ink-700 to-ink-950 ring-1 ring-ink-950',
          className,
        )}
      >
        <Character
          avatar={avatar}
          className={cn('absolute inset-0 size-full', dim && 'opacity-55 grayscale')}
        />
        <span className="absolute inset-1 rounded-full border border-dotted border-brass/35" />
      </span>
      {children && <span className="absolute inset-0 grid place-items-center">{children}</span>}
    </span>
  );
}
