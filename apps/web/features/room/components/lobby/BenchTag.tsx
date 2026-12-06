import { WifiOff } from 'lucide-react';
import type { LobbySeat } from '@secret-hitler/core';
import { cn } from '@/shared/utils/cn';
import { KickButton } from './KickButton';

type Props = { seat: LobbySeat; you: boolean; host: boolean; onKick?: () => void };

/**
 * A seated bench's tag over the chamber, where desktop reads the roll call: the name for screen
 * readers (the plaque is art), a brass Host band over the host's head, an away mark over the
 * faded character, and the host's kick button on the desk's corner. Placed in the bench's `em`.
 */
export function BenchTag({ seat, you, host, onKick }: Props) {
  const away = !seat.connected;
  return (
    <>
      <span className="sr-only">
        {seat.name}
        {you && ' (you)'}
        {host && ', Host'}
        {away && ', away'}
      </span>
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
