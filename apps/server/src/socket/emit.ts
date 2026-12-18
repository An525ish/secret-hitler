import { SERVER_EVENTS, project, type RoomView } from '@secret-hitler/core';
import type { Notifier, Room, Seat } from '../types/index.ts';
import type { GameServer } from './types.ts';

/** Seat tokens and connection ids never leave the server. Game state only via `project`. */
export function buildRoomView(room: Room, seat: Seat): RoomView {
  return {
    code: room.code,
    version: room.version,
    youId: seat.id,
    hostId: room.hostId,
    callUrl: room.callUrl,
    seats: room.seats.map((s) => ({
      id: s.id,
      name: s.name,
      avatar: s.avatar,
      connected: s.connectionId !== null,
    })),
    game: room.game && project(room.game, seat.id),
  };
}

/** The only place views are emitted. */
export function createNotifier(io: GameServer): Notifier {
  return {
    roomChanged(room) {
      for (const seat of room.seats) {
        if (!seat.connectionId) continue;
        io.sockets.sockets
          .get(seat.connectionId)
          ?.emit(SERVER_EVENTS.roomView, buildRoomView(room, seat));
      }
    },
    connectionClosed(connectionId, reason) {
      const socket = io.sockets.sockets.get(connectionId);
      if (!socket) return;
      delete socket.data.identity;
      socket.emit(SERVER_EVENTS.roomClosed, { reason });
    },
  };
}
