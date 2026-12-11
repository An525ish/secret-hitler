import { WifiOff } from 'lucide-react';
import type { LobbySeat } from '@secret-hitler/core';
import { Character } from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';
import { KickButton } from './KickButton';

type Props = {
  seat: LobbySeat;
  you: boolean;
  host: boolean;
  onKick?: (() => void) | undefined;
  /** Yours: tap the card to change your character. */
  onPick?: (() => void) | undefined;
};

/** An empty seat: a lacquer card back with a brass seal, lying face down. */
export function DossierBack({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'grid size-full place-items-center rounded-card border border-brass/40 shadow-card seat-back',
        className,
      )}
    >
      <span className="grid size-4 rotate-45 place-items-center border border-brass/50 sm:size-5">
        <span className="size-1.5 foil-surface sm:size-2" />
      </span>
    </div>
  );
}

/**
 * One player's dossier portrait: a spotlit photo over a caption strip, dealt face down and flipped
 * over when they take the seat; yours has a brass rim. The host's photo carries a brass band, an
 * away player's fades.
 */
export function DossierCard({ seat, you, host, onKick, onPick }: Props) {
  const away = !seat.connected;
  return (
    <li className="aspect-3/4 min-w-0 perspective-normal">
      <div className="grid size-full transition-transform duration-700 ease-spring transform-3d *:col-start-1 *:row-start-1 *:backface-hidden starting:rotate-y-180">
        <div
          className={cn(
            'relative flex min-h-0 flex-col rounded-card border p-1 shadow-card field-engraved transition-[scale] duration-150 has-[[data-pick]:active]:scale-97',
            you ? 'border-brass/70' : 'border-ink-700',
          )}
        >
          {onPick && (
            <button
              type="button"
              data-pick
              onClick={onPick}
              aria-label="Change your character"
              className="absolute inset-0 z-1 cursor-pointer rounded-card focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brass active:bg-ink-950/25"
            />
          )}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-card foil-sheen"
          />
          <span
            aria-hidden
            className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-radial-[at_50%_30%] from-ink-700 to-ink-950"
          >
            <Character
              avatar={seat.avatar}
              className={cn('absolute inset-0 size-full', away && 'opacity-40 grayscale')}
            />
            {host && (
              <span className="absolute inset-x-0 bottom-0 border-t border-ink-950 py-px text-center font-display text-[0.5rem] leading-tight font-bold tracking-[0.16em] text-ink-950 uppercase foil-surface sm:text-[0.5625rem]">
                Host
              </span>
            )}
            {away && (
              <span className="absolute inset-0 grid place-items-center text-fascist">
                <WifiOff className="size-5 [stroke-width:2.5]" />
              </span>
            )}
          </span>
          <span
            className={cn(
              'mt-1 truncate border-t border-ink-700 pt-1 text-center font-display text-[0.625rem] leading-tight font-bold tracking-[0.08em] uppercase sm:text-xs',
              you && 'border-brass/40 text-brass',
              away && 'text-paper-muted',
            )}
          >
            {seat.name}
            {you && <span className="sr-only"> (you)</span>}
            {host && <span className="sr-only">, Host</span>}
            {away && <span className="sr-only">, away</span>}
          </span>
          {onKick && (
            <KickButton name={seat.name} onKick={onKick} className="-top-1.5 -right-1.5" />
          )}
        </div>
        <DossierBack className="rotate-y-180" />
      </div>
    </li>
  );
}
