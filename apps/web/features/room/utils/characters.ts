import { AVATAR_COUNT, type PeekResult, type RoomView } from '@secret-hitler/core';
import { characterOf } from '../../../shared/utils/avatar.ts';

/** The character you asked for on join, and the one the server gave you instead. */
export type Reassigned = { from: number; to: number };

/** Characters the other seats hold, with each holder's name: the picker can't offer these. */
export function takenCharacters(room: RoomView): Map<number, string> {
  return new Map(
    room.seats.filter((seat) => seat.id !== room.youId).map((seat) => [seat.avatar, seat.name]),
  );
}

/** Every seated character from a peek, before you have a seat of your own. */
export function takenFromPeek(seats: PeekResult['seats']): Map<number, string> {
  return new Map(seats.map((seat) => [seat.avatar, seat.name]));
}

/** Keep the preferred character if free; otherwise the first free index. */
export function preferFreeAvatar(preferred: number, takenBy: ReadonlyMap<number, string>): number {
  if (!takenBy.has(preferred)) return preferred;
  for (let i = 0; i < AVATAR_COUNT; i++) {
    if (!takenBy.has(i)) return i;
  }
  return preferred;
}

/** Who holds a character besides you, for the `avatarTaken` copy. */
export function holderOf(room: RoomView | null, avatar: number): string | null {
  return room?.seats.find((seat) => seat.id !== room.youId && seat.avatar === avatar)?.name ?? null;
}

const named = (avatar: number) => characterOf(avatar).label.toLowerCase();

/**
 * The lobby's line after the server swapped your character on join. Gone once you pick another
 * or the holder leaves, since then it no longer explains anything.
 */
export function reassignedNotice(room: RoomView, reassigned: Reassigned | null): string | null {
  if (!reassigned) return null;
  const you = room.seats.find((seat) => seat.id === room.youId);
  const holder = holderOf(room, reassigned.from);
  if (!you || !holder || you.avatar !== reassigned.to) return null;
  return `${holder} had the ${named(reassigned.from)}, so you're the ${named(reassigned.to)}. Tap your seat to change.`;
}
