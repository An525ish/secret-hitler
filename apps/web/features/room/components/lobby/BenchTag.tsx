import { WifiOff } from 'lucide-react';
import type { LobbySeat } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { KickButton } from './KickButton';

type Props = {
  seat: LobbySeat;
  you: boolean;
  host: boolean;
  onKick?: (() => void) | undefined;
  /** Your seat: tap it to change your character. */
  onPick?: (() => void) | undefined;
};

/**
 * A seated bench's tag over the chamber, where desktop reads the roll call: the name for screen
 * readers (the plaque is art), a brass Host band over the head, an away mark over the faded
 * character, the host's kick button on the desk's corner, and on your seat a button over the
 * whole bench to change your character. Placed in the bench's `em`.
 */
export function BenchTag({ seat, you, host, onKick, onPick }: Props) {
  const away = !seat.connected;
  return (
    <>
      <span className="sr-only">
        {seat.name}
        {you && ' (you)'}
        {host && ', Host'}
        {away && ', away'}
      </span>
      {onPick && (
        <button
          type="button"
          onClick={onPick}
          aria-label="Change your character"
          className="pointer-events-auto absolute top-[-5.2em] left-0 h-[7.2em] w-full cursor-pointer rounded-card transition-[scale] duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brass active:scale-97 active:bg-ink-950/20"
        />
      )}
      {host && (
        <span
          aria-hidden
          className={cn(
            'absolute left-1/2 -translate-x-1/2',
            you ? 'bottom-[5em]' : 'bottom-[3.9em]',
          )}
        >
          <span className="block rounded-sm px-1.5 py-px font-display text-[0.625rem] leading-tight font-bold tracking-[0.16em] text-ink-950 uppercase shadow-card foil-surface">
            Host
          </span>
        </span>
      )}
      {away && (
        <WifiOff
          aria-hidden
          className="absolute bottom-[1.6em] left-1/2 size-[1.4em] -translate-x-1/2 text-fascist [stroke-width:2.5]"
        />
      )}
      {onKick && (
        <KickButton
          name={seat.name}
          onKick={onKick}
          className="pointer-events-auto top-[-0.8em] right-0 translate-x-1/2 -translate-y-1/2"
        />
      )}
    </>
  );
}
