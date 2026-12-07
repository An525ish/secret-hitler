import { AVATAR_COUNT, type PlayerId } from '@secret-hitler/core';
import type { Ctx, Identity, Room } from '../types/index.ts';
import { ServiceError } from '../utils/errors.ts';
import { commit, roomFor, seatFor } from './shared.ts';

/** Characters are unique in a room: two seats never share one. */
export function avatarTaken(room: Room, avatar: number, exceptId?: PlayerId): boolean {
  return room.seats.some((s) => s.id !== exceptId && s.avatar === avatar);
}

/**
 * The wanted character if it's free, else the lowest-numbered free one. `AVATAR_COUNT` exceeds
 * `MAX_PLAYERS`, so a seat that passed the room-full check always finds one.
 */
export function freeAvatar(room: Room, wanted: number): number {
  if (!avatarTaken(room, wanted)) return wanted;
  const free = Array.from({ length: AVATAR_COUNT }, (_, i) => i).find((i) => !avatarTaken(room, i));
  if (free === undefined) throw new ServiceError('roomFull');
  return free;
}

/** Lobby only. Another seat's character is refused. */
export function changeAvatar(ctx: Ctx, identity: Identity, avatar: number): void {
  const room = roomFor(ctx, identity);
  const seat = seatFor(room, identity.playerId);
  if (room.game) throw new ServiceError('gameInProgress');
  if (seat.avatar === avatar) return;
  if (avatarTaken(room, avatar, seat.id)) throw new ServiceError('avatarTaken');

  seat.avatar = avatar;
  commit(ctx, room);
}
