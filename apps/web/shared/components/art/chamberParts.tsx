import type { CSSProperties } from 'react';
import { characterOf } from '../../utils/avatar';
import { cn } from '../../utils/cn';
import { Character } from './Character';
import { Lamp } from './Lamp';

type Placed = { style: CSSProperties };

/**
 * Who sits on a bench: their character, and optionally a name plate, a dimmed "away" look and
 * the Host band.
 */
export type Occupant = { avatar: number; name?: string; away?: boolean; host?: boolean };

/**
 * The brass band just over the host's hat, in a box laid over the character's drawing. Art like
 * the rest: say "Host" in text nearby too.
 */
function HostBand({ avatar }: { avatar: number }) {
  return (
    <span className="absolute top-0 left-[11%] aspect-square w-[78%]">
      <span
        style={{ bottom: `calc(${(1 - characterOf(avatar).crown) * 100}% + 3% + 0.2rem)` }}
        className="absolute left-1/2 -translate-x-1/2 rounded-sm px-1.5 py-px font-display text-[0.625rem] leading-tight font-bold tracking-[0.16em] text-ink-950 uppercase shadow-card foil-surface"
      >
        Host
      </span>
    </span>
  );
}

/**
 * A bench: a desk whose vote lamp turns on in `order` once someone sits. Keyed by occupant, so
 * a new arrival sits down and lights the lamp instead of changing in place. `null` is empty.
 */
export function Bench({ seat, order, style }: { seat: Occupant | null; order: number } & Placed) {
  const who = seat && `${seat.avatar}:${seat.name ?? ''}`;
  return (
    <div className="chamber-bench" style={{ ...style, '--i': order } as CSSProperties}>
      {seat?.host && <HostBand avatar={seat.avatar} />}
      {seat ? (
        <Character
          key={who}
          avatar={seat.avatar}
          className={cn(
            'block w-[78%] transition-[translate,opacity] duration-300 ease-spring starting:translate-y-[15%] starting:opacity-0',
            seat.away && 'opacity-40',
          )}
        />
      ) : (
        <div className="aspect-square w-[78%]" />
      )}
      <div className={cn('chamber-desk', !seat && 'opacity-50')}>
        {seat && <div key={who} className="chamber-light" />}
        {seat?.name && <p className="chamber-plate">{seat.name}</p>}
      </div>
    </div>
  );
}

/** Your seat at the front, under its own light, with a gold nameplate. */
export function YourSeat({
  avatar,
  name,
  host = false,
  style,
}: { avatar: number | null; name: string; host?: boolean } & Placed) {
  return (
    <div className="chamber-bench" style={style}>
      <div className="chamber-spot top-[80%] left-1/2 h-[420%] w-[300%]" />
      {host && avatar !== null && <HostBand avatar={avatar} />}
      {avatar === null ? (
        <div className="aspect-square w-[78%]" />
      ) : (
        // Keyed by character, so a new pick sits down instead of changing in place.
        <Character
          key={avatar}
          avatar={avatar}
          className="block w-[78%] transition-[translate,opacity] duration-200 ease-spring starting:translate-y-[15%] starting:opacity-0"
        />
      )}
      <div className="chamber-desk" />
      <p className="mt-[8%] max-w-[160%] truncate rounded-sm px-[0.6em] py-[0.1em] font-display text-[1.15em] leading-tight font-bold tracking-[0.14em] text-ink-950 uppercase foil-surface">
        {name}
      </p>
    </div>
  );
}

/**
 * The speaker's rostrum at the far end: the jade lamp on a fluted, stepped stand. The lamp sits
 * dark until `lit`, then comes on once over the dark one.
 */
export function Rostrum({ lit }: { lit: boolean }) {
  return (
    <div className="z-[1] flex w-[calc(26*var(--u))] -translate-x-1/2 -translate-y-[88%] flex-col items-center chamber-far">
      <div className="relative z-[1] -mb-[4%] w-[68%]">
        <Lamp className="block w-full brightness-50 saturate-50" />
        {lit && (
          <>
            <div className="chamber-glow" />
            <Lamp className="absolute inset-0 block w-full chamber-lamp-on" />
          </>
        )}
      </div>
      <div className="h-[calc(1.6*var(--u))] w-full rounded-t-sm foil-surface" />
      <div className="h-[calc(8*var(--u))] w-[86%] chamber-rostrum" />
      <div className="h-[calc(1.4*var(--u))] w-[104%] rounded-sm bg-ink-800" />
    </div>
  );
}
