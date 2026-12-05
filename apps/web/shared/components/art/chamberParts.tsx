import type { CSSProperties } from 'react';
import { Character } from './Character';
import { Lamp } from './Lamp';

type Placed = { style: CSSProperties };

/** A seated bench: the character behind a desk whose vote lamp turns on in `order`. */
export function Bench({ avatar, order, style }: { avatar: number; order: number } & Placed) {
  return (
    <div className="chamber-bench" style={{ ...style, '--i': order } as CSSProperties}>
      <Character avatar={avatar} className="block w-[78%]" />
      <div className="chamber-desk">
        <div className="chamber-light" />
      </div>
    </div>
  );
}

/** Your seat at the front, under its own light, with a gold nameplate. */
export function YourSeat({
  avatar,
  name,
  style,
}: { avatar: number | null; name: string } & Placed) {
  return (
    <div className="chamber-bench" style={style}>
      <div className="chamber-spot top-[80%] left-1/2 h-[420%] w-[300%]" />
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

/** The speaker's rostrum at the far end: the jade lamp on a fluted, stepped stand. */
export function Rostrum() {
  return (
    <div className="z-[1] flex w-[calc(26*var(--u))] -translate-x-1/2 -translate-y-[88%] flex-col items-center chamber-far">
      <Lamp className="-mb-[4%] block w-[68%]" />
      <div className="h-[calc(1.6*var(--u))] w-full rounded-t-sm foil-surface" />
      <div className="h-[calc(8*var(--u))] w-[86%] chamber-rostrum" />
      <div className="h-[calc(1.4*var(--u))] w-[104%] rounded-sm bg-ink-800" />
    </div>
  );
}
