import { MAX_PLAYERS, type LobbySeat, type PeekResult, type RoomView } from '@secret-hitler/core';
import type { Occupant } from '@/shared/components/art';

/** Benches besides yours: every other seat a full room holds. */
const BENCHES = MAX_PLAYERS - 1;

/** Everyone but you, in the order they joined: who sits on each bench, from the first. */
export function benchSeats(room: RoomView | null): LobbySeat[] {
  return (room?.seats ?? []).filter((seat) => seat.id !== room?.youId);
}

/**
 * Everyone but you, in the order they joined with the host marked, then empty benches up to a
 * full room. Before the room arrives (`null`) the benches hold the join screen's `preview`, so
 * they don't empty and refill as you sit; with no preview every bench is empty.
 */
export function lobbyBenches(
  room: RoomView | null,
  preview: PeekResult | null = null,
): (Occupant | null)[] {
  const others: Occupant[] = room
    ? benchSeats(room).map((seat) => ({
        avatar: seat.avatar,
        name: seat.name,
        away: !seat.connected,
        host: seat.id === room.hostId,
      }))
    : (preview?.seats ?? []).map((seat) => ({
        avatar: seat.avatar,
        name: seat.name,
        host: seat.host,
      }));
  return Array.from({ length: BENCHES }, (_, i) => others[i] ?? null);
}
