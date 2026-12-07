'use client';

import { useState, type ReactNode } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { bannerFor, type Banner } from '../../utils/banner';
import type { Tier } from '../../utils/camera';

type Props = {
  tier: Tier;
  game: PlayerView;
  /** A caption moment (the vote count) drawn in the banner. The headline stays for screen readers. */
  moment?: ReactNode;
};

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
const ENTER = {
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

function Ribbon({ tier, lit, className, onAnimationEnd, children }: RibbonProps) {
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

function Line({ banner, tier }: { banner: Banner; tier: Tier }) {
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

type Shown = { banner: Banner; key: number; leaving: { banner: Banner; key: number } | null };

/**
 * The headline as a ribbon at the top centre, between the empty top-left and the menu: loud on
 * your move (gold foil, a spring settle), quiet while you wait (names lit). A new line cross-fades
 * over the old one. Centred while it fits, it gives way leftward before it would reach the menu.
 */
export function TurnBanner({ tier, game, moment }: Props) {
  const banner = bannerFor(game);
  const [shown, setShown] = useState<Shown>({ banner, key: 0, leaving: null });
  if (banner.text !== shown.banner.text || banner.tone !== shown.banner.tone) {
    setShown({
      banner,
      key: shown.key + 1,
      leaving: { banner: shown.banner, key: shown.key },
    });
  }
  const { leaving } = shown;

  return (
    <div
      data-banner
      className={cn(
        'absolute inset-x-0 top-[env(safe-area-inset-top)] bottom-0 grid items-center pointer-events-none!',
        'grid-cols-[minmax(0,1fr)_minmax(0,max-content)_minmax(var(--banner-clear),1fr)]',
        'pr-[max(var(--hud-pad),env(safe-area-inset-right))] pl-[max(var(--hud-pad),env(safe-area-inset-left))]',
        // The menu button's width and a 0.75rem gap, so the ribbon never crowds it.
        '[--banner-clear:3.5rem] @[40rem]:[--banner-clear:3.75rem]',
      )}
    >
      <h2 aria-live="polite" className="sr-only">
        {banner.text}
      </h2>
      <div className="col-start-2 grid min-w-0 justify-items-center *:[grid-area:1/1]">
        {moment ? (
          <Ribbon key="moment" tier={tier} lit className={ENTER.wait}>
            {moment}
          </Ribbon>
        ) : (
          <>
            {leaving && (
              <Ribbon
                key={leaving.key}
                tier={tier}
                lit={leaving.banner.tone === 'turn'}
                className="banner-out"
                onAnimationEnd={() => setShown((s) => ({ ...s, leaving: null }))}
              >
                <Line banner={leaving.banner} tier={tier} />
              </Ribbon>
            )}
            <Ribbon
              key={shown.key}
              tier={tier}
              lit={shown.banner.tone === 'turn'}
              className={ENTER[shown.banner.tone]}
            >
              <Line banner={shown.banner} tier={tier} />
            </Ribbon>
          </>
        )}
      </div>
    </div>
  );
}
