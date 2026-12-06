import { UserX } from 'lucide-react';
import { MAX_PLAYERS, type LobbySeat, type RoomView } from '@secret-hitler/core';
import { Avatar, Badge } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

type Props = { room: RoomView; onKick: (seat: LobbySeat) => void };

/** Everyone in the room in join order, as name plates. The host can kick anyone but themself. */
export function RollCall({ room, onKick }: Props) {
  const isHost = room.youId === room.hostId;
  return (
    <section aria-labelledby="players-heading" className="flex flex-col gap-3">
      <h2
        id="players-heading"
        className="flex items-baseline justify-between font-display text-sm font-semibold tracking-[0.24em] text-brass uppercase"
      >
        Players
        <span className="text-base tracking-[0.12em] text-paper-muted tabular-nums">
          {room.seats.length}/{MAX_PLAYERS}
        </span>
      </h2>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {room.seats.map((seat) => {
          const you = seat.id === room.youId;
          return (
            <li
              key={seat.id}
              className={cn(
                'flex min-h-12 min-w-0 items-center gap-2.5 rounded-card border bg-ink-950 py-0.5 pr-0.5 pl-2 transition-[translate,opacity] duration-300 ease-spring starting:translate-y-2 starting:opacity-0',
                you ? 'border-brass/50' : 'border-ink-700',
              )}
            >
              <Avatar
                avatar={seat.avatar}
                size="sm"
                className={cn(!seat.connected && 'opacity-50')}
              />
              <span className="min-w-0 flex-1 truncate font-medium">{seat.name}</span>
              <span className="flex shrink-0 gap-1 pr-1.5">
                {you && <Badge kind="you" iconOnly />}
                {seat.id === room.hostId && <Badge kind="host" iconOnly />}
                {!seat.connected && <Badge kind="away" iconOnly />}
              </span>
              {isHost && !you && (
                <button
                  type="button"
                  aria-label={`Kick ${seat.name}`}
                  onClick={() => onKick(seat)}
                  className="-ml-1.5 grid size-11 shrink-0 place-items-center rounded-pill text-paper-muted transition-transform duration-150 hover:bg-ink-800 hover:text-fascist active:scale-97"
                >
                  <UserX aria-hidden className="size-5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
