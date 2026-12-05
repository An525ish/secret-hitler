import { Character } from '../art/Character';
import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'size-8',
  md: 'size-12',
  lg: 'size-16',
  /** Scales with the nearest size container (the game table); a seat sets `--seat-m`. */
  fluid: 'size-[var(--seat-m,clamp(1.75rem,12cqmin,5.5rem))]',
} as const;

/** Stamp text size per medallion; `sm` is too small for text and gets a bar instead. */
const STAMP_TEXT: Record<keyof typeof SIZES, string | null> = {
  sm: null,
  md: 'text-[0.5rem]',
  lg: 'text-[0.625rem]',
  fluid: 'text-[clamp(0.3rem,2cqmin,0.875rem)]',
};

type Props = {
  avatar: number;
  size?: keyof typeof SIZES;
  dead?: boolean;
  className?: string;
};

/** Decorative: the player's name is always rendered next to it, so it carries no label. */
export function Avatar({ avatar, size = 'md', dead = false, className }: Props) {
  const stampText = STAMP_TEXT[size];
  return (
    <span
      aria-hidden
      className={cn(
        'relative inline-flex shrink-0 overflow-hidden rounded-pill bg-ink-950 ring-1 ring-ink-600',
        SIZES[size],
        className,
      )}
    >
      <Character avatar={avatar} className={cn('size-full', dead && 'opacity-50 grayscale')} />
      {dead &&
        (stampText ? (
          <span className="absolute inset-0 grid place-items-center">
            <span
              className={cn(
                'stamp border px-0.5 leading-none tracking-normal text-fascist',
                stampText,
              )}
            >
              Executed
            </span>
          </span>
        ) : (
          <span className="absolute inset-x-0 top-1/2 h-0.5 -rotate-45 bg-fascist" />
        ))}
    </span>
  );
}
