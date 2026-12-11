import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';
import type { Banner } from '../../utils/banner';
import type { Tier } from '../../utils/camera';

const TYPE: Record<Tier, string> = {
  compact: 'text-[0.8125rem] tracking-[0.05em] @[22.5rem]:text-sm',
  medium: 'text-base tracking-[0.08em]',
  wide: 'text-lg tracking-[0.08em]',
};

const SIZE: Record<Tier, string> = {
  compact: 'min-h-9 gap-2 px-4 py-1',
  medium: 'min-h-10 gap-2.5 px-6 py-1',
  wide: 'min-h-11 gap-3 px-7 py-1.5',
};

/** Your move settles in with a spring; a waiting line just drops in. */
export const BANNER_ENTER = {
  turn: '[transition:opacity_200ms_ease-out,scale_450ms_var(--ease-spring)] starting:scale-90 starting:opacity-0',
  wait: 'transition-[opacity,translate] duration-200 ease-out starting:-translate-y-1.5 starting:opacity-0',
} as const;

function Diamond({ lit }: { lit: boolean }) {
  return <span className={cn('size-1.5 shrink-0 rotate-45', lit ? 'bg-brass' : 'bg-brass/45')} />;
}

type RibbonProps = {
  tier: Tier;
  lit: boolean;
  className?: string;
  onAnimationEnd?: () => void;
  children: ReactNode;
};

/** Lacquer ribbon with pointed brass ends: the turn line's face. */
export function BannerRibbon({ tier, lit, className, onAnimationEnd, children }: RibbonProps) {
  return (
    <div
      data-tone={lit ? 'turn' : 'wait'}
      onAnimationEnd={onAnimationEnd}
      className={cn(
        'pointer-events-auto flex max-w-full min-w-0 items-center justify-center turn-banner',
        SIZE[tier],
        className,
      )}
    >
      <Diamond lit={lit} />
      {children}
      <Diamond lit={lit} />
    </div>
  );
}

/** The banner's words: names lit while you wait, foil on your move. */
export function BannerLine({ banner, tier }: { banner: Banner; tier: Tier }) {
  const turn = banner.tone === 'turn';
  return (
    <span
      aria-hidden
      className={cn(
        'line-clamp-2 min-w-0 text-center font-display leading-[1.1] font-bold text-balance uppercase',
        TYPE[tier],
        turn ? 'foil' : 'text-paper-muted',
      )}
    >
      {turn
        ? banner.text
        : banner.parts.map((part, i) =>
            part.name ? (
              <span key={i} className="text-paper">
                {part.text}
              </span>
            ) : (
              part.text
            ),
          )}
    </span>
  );
}
