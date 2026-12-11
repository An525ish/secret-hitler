'use client';

import { useState, type ReactNode } from 'react';
import type { PlayerView } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { bannerFor, type Banner } from '../../utils/banner';
import type { Tier } from '../../utils/camera';
import { BANNER_ENTER, BannerLine, BannerRibbon } from './BannerRibbon';

type Props = {
  tier: Tier;
  game: PlayerView;
  /** A caption moment (the vote count) drawn in the banner. The headline stays for screen readers. */
  moment?: ReactNode;
  /**
   * Medium and wide put the ribbon on the carpet (`FloorCue`); the HUD keeps only the live
   * region so the top stays clear.
   */
  face?: 'hud' | 'live';
};

type Shown = { banner: Banner; key: number; leaving: { banner: Banner; key: number } | null };

/**
 * The headline as a ribbon at the top centre, between the empty top-left and the menu: loud on
 * your move (gold foil, a spring settle), quiet while you wait (names lit). A new line cross-fades
 * over the old one. Centred while it fits, it gives way leftward before it would reach the menu.
 * On medium and wide (`face="live"`) only the polite live region stays here.
 */
export function TurnBanner({ tier, game, moment, face = 'hud' }: Props) {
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
      {face === 'hud' && (
        <div className="col-start-2 grid min-w-0 justify-items-center *:[grid-area:1/1]">
          {moment ? (
            <BannerRibbon key="moment" tier={tier} lit className={BANNER_ENTER.wait}>
              {moment}
            </BannerRibbon>
          ) : (
            <>
              {leaving && (
                <BannerRibbon
                  key={leaving.key}
                  tier={tier}
                  lit={leaving.banner.tone === 'turn'}
                  className="banner-out"
                  onAnimationEnd={() => setShown((s) => ({ ...s, leaving: null }))}
                >
                  <BannerLine banner={leaving.banner} tier={tier} />
                </BannerRibbon>
              )}
              <BannerRibbon
                key={shown.key}
                tier={tier}
                lit={shown.banner.tone === 'turn'}
                className={BANNER_ENTER[shown.banner.tone]}
              >
                <BannerLine banner={shown.banner} tier={tier} />
              </BannerRibbon>
            </>
          )}
        </div>
      )}
    </div>
  );
}
