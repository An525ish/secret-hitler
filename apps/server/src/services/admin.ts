import type { AdminLive, AdminRoom } from '@secret-hitler/core';
import type { Ctx } from '../types/index.ts';
import { ServiceError } from '../utils/errors.ts';
import { closeRoom, gameActive } from './shared.ts';

/** Counts across every room. `sockets` comes from the transport, which services can't see. */
export function liveCounts(ctx: Ctx, sockets: number): AdminLive {
  const live: AdminLive = { sockets, rooms: 0, games: 0, seated: 0, connected: 0 };
  for (const room of ctx.store.all()) {
    live.rooms++;
    if (gameActive(room)) live.games++;
    live.seated += room.seats.length;
    live.connected += room.seats.filter((s) => s.connectionId).length;
  }
  return live;
}

/** Every open room, most recently active first. Names and characters, never tokens. */
export function listRooms(ctx: Ctx): AdminRoom[] {
  return [...ctx.store.all()]
    .sort((a, b) => b.lastActivity - a.lastActivity)
    .map((room) => ({
      code: room.code,
      phase: room.game?.turn.phase ?? 'lobby',
      policies: room.game
        ? { liberal: room.game.board.liberal, fascist: room.game.board.fascist }
        : null,
      players: room.seats.map((s) => ({
        name: s.name,
        avatar: s.avatar,
        connected: s.connectionId !== null,
        host: s.id === room.hostId,
      })),
      createdAt: room.createdAt,
      lastActivity: room.lastActivity,
    }));
}

/** Ends the room for everyone in it: each connected phone is told why before it goes. */
export function closeRoomByAdmin(ctx: Ctx, code: string): void {
  const room = ctx.store.get(code);
  if (!room) throw new ServiceError('roomNotFound');
  for (const seat of room.seats) {
    if (seat.connectionId) ctx.notify.connectionClosed(seat.connectionId, 'closedByAdmin');
  }
  closeRoom(ctx, room, 'admin');
}
