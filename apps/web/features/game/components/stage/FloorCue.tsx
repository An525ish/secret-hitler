'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { Character } from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';
import { bannerFor, type Banner } from '../../utils/banner';
import type { Tier } from '../../utils/camera';
import { cueFacts } from '../../utils/cueFacts';
import type { CueLayout } from '../../utils/cueLayout';
import { BANNER_ENTER, BannerLine } from '../frame/BannerRibbon';

type Props = {
  tier: Exclude<Tier, 'compact'>;
  game: PlayerView;
  /** Avatar per player, from the room. */
  roster: readonly LobbySeat[];
  /** A caption moment (the vote count) drawn in the paper. The HUD keeps the live region. */
  moment?: ReactNode;
  layout: CueLayout;
};

type Shown = { banner: Banner; key: number; leaving: { banner: Banner; key: number } | null };

const SIZE = {
  medium: { face: 'size-12', pair: 'size-10', gap: 'gap-3 px-5 py-2.5', title: 'text-[0.6875rem]' },
  wide: { face: 'size-14', pair: 'size-11', gap: 'gap-4 px-6 py-3', title: 'text-xs' },
} as const;

/**
 * A dossier portrait in a brass ring. When it is the one the table waits on, a small brass
 * pointer orbits the ring and turns toward their bench, so the eye follows it across the floor.
 */
function Medallion({
  avatar,
  size,
  angle,
}: {
  avatar: number;
  size: string;
  angle: number | null;
}) {
  return (
    <span className={cn('relative grid shrink-0 place-items-center', size)}>
      <span className="absolute inset-0 rounded-full foil-surface" />
      <span className="absolute inset-[3px] overflow-hidden rounded-full bg-radial-[at_50%_30%] from-ink-700 to-ink-950 shadow-[inset_0_0_0.5rem_oklch(0_0_0/0.6)]">
        <Character
          avatar={avatar}
          className="absolute inset-0 size-full origin-[50%_28%] scale-[1.55]"
        />
      </span>
      {angle !== null && (
        <span
          aria-hidden
          style={{ rotate: `${angle}deg` } as CSSProperties}
          className="absolute inset-0 transition-[rotate] duration-500 ease-camera"
        >
          <span className="absolute top-1/2 -right-2.5 -translate-y-1/2 border-y-[0.4rem] border-l-[0.65rem] border-y-transparent border-l-brass drop-shadow-[0_0_0.25rem_var(--color-brass)]" />
        </span>
      )}
    </span>
  );
}

/**
 * The ballot box: one brass diamond per player still in, lit once they have voted and never
 * showing how. The same public count as "Votes in: 3 of 6", drawn as the box filling.
 */
function BallotBox({ game }: { game: PlayerView }) {
  const alive = game.players.filter((p) => p.alive);
  const cast = alive.filter((p) => p.hasVoted).length;
  return (
    <div aria-hidden className="flex w-full flex-col items-center gap-1.5">
      <span className="flex w-full items-center gap-2">
        <i className="h-px flex-1 bg-linear-to-r from-transparent to-brass/45" />
        <i className="size-1 rotate-45 bg-brass/70" />
        <i className="h-px flex-1 bg-linear-to-l from-transparent to-brass/45" />
      </span>
      <span className="flex items-center gap-2.5">
        <ul className="flex items-center gap-1.5">
          {alive.map((p) => (
            <li
              key={p.id}
              className={cn(
                'size-2 rotate-45 border border-brass/70 transition-[background-color,scale] duration-200 ease-spring',
                p.hasVoted
                  ? 'scale-125 bg-brass shadow-[0_0_0.5rem_var(--color-brass)]'
                  : 'bg-ink-950',
              )}
            />
          ))}
        </ul>
        <span className="font-typewriter text-[0.6875rem] tracking-[0.18em] text-brass tabular-nums">
          {cast}/{alive.length}
        </span>
      </span>
    </div>
  );
}

/**
 * The turn line for medium and wide screens, as an order paper on the chamber floor: a gold
 * lacquer plaque with the session's engraved title, the headline, and the portrait of whoever
 * the table waits on (both names up for the vote, then the ballot box fills beneath). It belongs
 * to the screen, not the table, so the camera never hides it, and it glides to its next spot on
 * the camera's own clock (`cueLayout`). On your move it turns gold and breathes. Phones keep
 * the top banner. Decorative: the live region stays in `TurnBanner`.
 */
export function FloorCue({ tier, game, roster, moment, layout }: Props) {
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
  const { title, faces } = cueFacts(game);
  const size = SIZE[tier];
  const avatarOf = (id: PlayerId) => roster.find((s) => s.id === id)?.avatar ?? 0;
  const voting = game.phase === 'voting';
  // The dark portraits weigh the left, so with them the paper sits a few px right of true centre.
  const nudge = faces.length > 1 ? 20 : faces.length === 1 ? 14 : 0;
  const pointer = faces.length === 1 && banner.tone === 'wait' ? layout.angle : null;

  return (
    <div
      aria-hidden
      data-tone={banner.tone}
      style={{ top: layout.top, marginLeft: nudge } as CSSProperties}
      className="pointer-events-none absolute left-1/2 z-10 w-max max-w-[min(76%,34rem)] min-w-[min(100%,17rem)] -translate-1/2 floor-cue"
    >
      <div className={cn('flex flex-col items-center gap-2.5 deco-frame order-paper', size.gap)}>
        <div className="flex w-full min-w-0 items-center justify-center gap-4">
          {faces.length > 0 && (
            <span
              key={faces.join()}
              className={cn(
                'flex shrink-0 items-center transition-[opacity,scale] duration-300 ease-spring starting:scale-75 starting:opacity-0',
                faces.length > 1 && '-space-x-3',
              )}
            >
              {faces.map((id) => (
                <Medallion
                  key={id}
                  avatar={avatarOf(id)}
                  size={faces.length > 1 ? size.pair : size.face}
                  angle={pointer}
                />
              ))}
            </span>
          )}
          <div className="flex min-w-0 flex-col items-center gap-1">
            <span className={cn('role-engraved tracking-[0.28em]! whitespace-nowrap', size.title)}>
              {title}
            </span>
            <div className="grid min-w-0 justify-items-center *:[grid-area:1/1]">
              {moment ? (
                <div key="moment" className={cn('min-w-0', BANNER_ENTER.wait)}>
                  {moment}
                </div>
              ) : (
                <>
                  {leaving && (
                    <div
                      key={leaving.key}
                      className="banner-out min-w-0"
                      onAnimationEnd={() => setShown((s) => ({ ...s, leaving: null }))}
                    >
                      <BannerLine banner={leaving.banner} tier={tier} />
                    </div>
                  )}
                  <div key={shown.key} className={cn('min-w-0', BANNER_ENTER[shown.banner.tone])}>
                    <BannerLine banner={shown.banner} tier={tier} />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        {voting && <BallotBox game={game} />}
      </div>
    </div>
  );
}
