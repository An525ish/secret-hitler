import { MAX_PLAYERS, type RoomView } from '@secret-hitler/core';
import type { Occupant } from '@/shared/components/art';

/** Benches besides yours: every other seat a full room holds. */
const BENCHES = MAX_PLAYERS - 1;

/**
 * Everyone but you, in the order they joined, then empty benches up to a full room. Before the
 * room arrives (`null`) every bench is empty.
 */
export function lobbyBenches(room: RoomView | null): (Occupant | null)[] {
  const others = (room?.seats ?? [])
    .filter((seat) => seat.id !== room?.youId)
    .map((seat): Occupant => ({ avatar: seat.avatar, name: seat.name, away: !seat.connected }));
  return Array.from({ length: BENCHES }, (_, i) => others[i] ?? null);
}
