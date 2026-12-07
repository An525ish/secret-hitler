import { MAX_PLAYERS, type LobbySeat, type RoomView } from '@secret-hitler/core';
import { openSeats, rollCall } from '../../utils/rollCall';
import { DossierBack, DossierCard } from './DossierCard';

type Props = { room: RoomView; onKick: (seat: LobbySeat) => void; onPick: () => void };

/**
 * All ten seats as dossier portraits: yours first, then the rest in join order, then a face-down
 * card for each seat still open. Tap yours to change your character; the host can kick anyone
 * but themself. Desktop reads the roll call off the chamber's benches instead (`BenchTag`).
 */
export function RollCall({ room, onKick, onPick }: Props) {
  const isHost = room.youId === room.hostId;

  return (
    <section aria-labelledby="players-heading" className="flex flex-col gap-3 lg:hidden">
      <h2
        id="players-heading"
        className="flex items-center gap-3 font-display text-sm font-semibold tracking-[0.24em] text-brass uppercase"
      >
        Players
        <span aria-hidden className="h-px flex-1 bg-linear-to-r from-brass/50 to-brass/10" />
        <span className="text-base tracking-[0.12em] text-paper-muted tabular-nums">
          {room.seats.length}/{MAX_PLAYERS}
        </span>
      </h2>
      <ul className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {rollCall(room).map((seat) => {
          const you = seat.id === room.youId;
          return (
            <DossierCard
              key={seat.id}
              seat={seat}
              you={you}
              host={seat.id === room.hostId}
              onKick={isHost && !you ? () => onKick(seat) : undefined}
              onPick={you ? onPick : undefined}
            />
          );
        })}
        {openSeats(room).map((n) => (
          <li key={n} aria-hidden className="aspect-3/4 min-w-0">
            <DossierBack />
          </li>
        ))}
      </ul>
    </section>
  );
}
