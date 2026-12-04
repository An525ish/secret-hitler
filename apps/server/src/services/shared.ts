import type { PlayerId } from '@secret-hitler/core';
import type { Ctx, Identity, Room, Seat } from '../types/index.ts';
import { ServiceError } from '../utils/errors.ts';
import { logger } from '../utils/logger.ts';

export function roomFor(ctx: Ctx, identity: Identity): Room {
  const room = ctx.store.get(identity.code);
  if (!room) throw new ServiceError('notInRoom');
  return room;
}

export function seatFor(room: Room, playerId: PlayerId): Seat {
  const seat = room.seats.find((s) => s.id === playerId);
  if (!seat) throw new ServiceError('notInRoom');
  return seat;
}

export function requireHost(room: Room, playerId: PlayerId): void {
  if (room.hostId !== playerId) throw new ServiceError('notHost');
}

export function gameActive(room: Room): boolean {
  return room.game !== null && room.game.turn.phase !== 'gameOver';
}

/** Seated in the running game: can't be removed without breaking it. */
export function inActiveGame(room: Room, playerId: PlayerId): boolean {
  return gameActive(room) && room.game!.players.some((p) => p.id === playerId);
}

export function clearGrace(room: Room, playerId: PlayerId): void {
  clearTimeout(room.graceTimers.get(playerId));
  room.graceTimers.delete(playerId);
}

/** Removes a seat and hands host to the first connected seat if needed. */
export function removeSeat(room: Room, playerId: PlayerId): void {
  clearGrace(room, playerId);
  room.seats = room.seats.filter((s) => s.id !== playerId);
  if (room.hostId === playerId && room.seats.length > 0) {
    room.hostId = (room.seats.find((s) => s.connectionId) ?? room.seats[0]!).id;
  }
}

export function closeRoom(ctx: Ctx, room: Room, reason: string): void {
  for (const timer of room.graceTimers.values()) clearTimeout(timer);
  room.graceTimers.clear();
  ctx.store.delete(room.code);
  ctx.notify.roomClosed(room.code);
  logger.info('room closed', { code: room.code, reason });
}

/** Every change goes through here: bump version, mark activity, broadcast. */
export function commit(ctx: Ctx, room: Room): void {
  room.version += 1;
  room.lastActivity = Date.now();
  ctx.notify.roomChanged(room);
}
