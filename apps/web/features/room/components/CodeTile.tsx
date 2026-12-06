import type { CSSProperties } from 'react';
import { cn } from '@/shared/utils/cn';

type Props = {
  char: string | undefined;
  /** Letter size and border color; the tile takes its size from the parent grid. */
  className?: string;
  /** Flips in this many steps after the first tile. */
  order?: number;
  /** Milliseconds before the first tile flips. */
  delay?: number;
};

/** One split-flap tile cut into the lacquer, hinged across the middle; its letter flips down. */
export function CodeTile({ char, className, order = 0, delay = 0 }: Props) {
  return (
    <span
      className={cn(
        'relative grid place-items-center overflow-hidden rounded-card border-2 perspective-near field-engraved after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-ink-950',
        className,
      )}
    >
      {char ? (
        <span
          key={char}
          style={{ transitionDelay: `${delay + order * 90}ms` } as CSSProperties}
          className="font-display font-bold text-paper transition-[transform,opacity] duration-200 ease-out starting:-rotate-x-90 starting:opacity-0"
        >
          {char}
        </span>
      ) : (
        <span className="h-0.5 w-3 rounded-pill bg-ink-600" />
      )}
    </span>
  );
}
