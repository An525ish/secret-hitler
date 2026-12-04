import {
  CLIENT_EVENTS,
  emptySchema,
  lobbyKickSchema,
  roomCreateSchema,
  roomJoinSchema,
  tableWatchSchema,
} from '@secret-hitler/core';
import { disconnect } from '../../services/presence.ts';
import { createRoom, joinRoom, kickPlayer, leaveRoom, watchRoom } from '../../services/rooms.ts';
import type { Ctx } from '../../types/index.ts';
import { identityOf, onIntent } from '../intent.ts';
import type { GameSocket } from '../types.ts';

/** Joining is costlier than playing: it's the only thing worth brute-forcing (room codes). */
const JOIN_COST = 5;

export function registerRoomHandlers(ctx: Ctx, socket: GameSocket): void {
  /** One socket holds one seat. Moving rooms releases the old seat like a disconnect. */
  const releaseCurrentSeat = () => {
    if (socket.data.identity) disconnect(ctx, socket.data.identity, socket.id);
    delete socket.data.identity;
  };

  onIntent(socket, CLIENT_EVENTS.roomCreate, roomCreateSchema, JOIN_COST, (payload) => {
    releaseCurrentSeat();
    const result = createRoom(ctx, payload, socket.id);
    socket.data.identity = { code: result.code, playerId: result.playerId };
    return result;
  });

  onIntent(socket, CLIENT_EVENTS.roomJoin, roomJoinSchema, JOIN_COST, (payload) => {
    releaseCurrentSeat();
    const result = joinRoom(ctx, payload, socket.id);
    socket.data.identity = { code: result.code, playerId: result.playerId };
    return result;
  });

  /** A watcher holds no seat, so every intent after this fails with `notInRoom`. */
  onIntent(socket, CLIENT_EVENTS.tableWatch, tableWatchSchema, JOIN_COST, ({ code }) => {
    releaseCurrentSeat();
    watchRoom(ctx, code, socket.id);
  });

  onIntent(socket, CLIENT_EVENTS.roomLeave, emptySchema, 1, () => {
    leaveRoom(ctx, identityOf(socket), socket.id);
    delete socket.data.identity;
  });

  onIntent(socket, CLIENT_EVENTS.lobbyKick, lobbyKickSchema, 1, ({ playerId }) =>
    kickPlayer(ctx, identityOf(socket), playerId),
  );
}
