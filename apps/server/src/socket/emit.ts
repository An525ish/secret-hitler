import { SERVER_EVENTS, project, type RoomView, type TableView } from '@secret-hitler/core';
import type { Notifier, Room, Seat } from '../types/index.ts';
import type { GameServer } from './types.ts';

const tableChannel = (code: string) => `table:${code}`;

/** Seat tokens and connection ids never leave the server. Game state only via `project`. */
export function buildRoomView(room: Room, seat: Seat): RoomView {
  return {
    ...publicRoom(room),
    youId: seat.id,
    game: room.game && project(room.game, seat.id),
  };
}

/** What a big screen may see: public seats and the `'table'` projection. */
export function buildTableView(room: Room): TableView {
  return { ...publicRoom(room), game: room.game && project(room.game, 'table') };
}

/** Everything both views share. No game: each caller projects it once, for its own viewer. */
function publicRoom(room: Room): Omit<TableView, 'game'> {
  return {
    code: room.code,
    version: room.version,
    hostId: room.hostId,
    seats: room.seats.map((s) => ({
      id: s.id,
      name: s.name,
      avatar: s.avatar,
      connected: s.connectionId !== null,
    })),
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
      io.to(tableChannel(room.code)).emit(SERVER_EVENTS.tableView, buildTableView(room));
    },
    connectionClosed(connectionId, reason) {
      const socket = io.sockets.sockets.get(connectionId);
      if (!socket) return;
      delete socket.data.identity;
      socket.emit(SERVER_EVENTS.roomClosed, { reason });
    },
    watch(connectionId, room) {
      const socket = io.sockets.sockets.get(connectionId);
      if (!socket) return;
      for (const channel of socket.rooms) {
        if (channel.startsWith('table:')) void socket.leave(channel);
      }
      void socket.join(tableChannel(room.code));
      socket.emit(SERVER_EVENTS.tableView, buildTableView(room));
    },
    roomClosed(code) {
      io.to(tableChannel(code)).emit(SERVER_EVENTS.roomClosed, { reason: 'expired' });
      io.in(tableChannel(code)).socketsLeave(tableChannel(code));
    },
  };
}
