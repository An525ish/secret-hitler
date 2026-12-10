import {
  CLIENT_EVENTS,
  emptySchema,
  lobbyAvatarSchema,
  lobbyKickSchema,
  roomCreateSchema,
  roomJoinSchema,
  roomPeekSchema,
} from '@secret-hitler/core';
import { changeAvatar } from '../../services/characters.ts';
import { disconnect } from '../../services/presence.ts';
import { createRoom, joinRoom, kickPlayer, leaveRoom, peekRoom } from '../../services/rooms.ts';
import type { Ctx } from '../../types/index.ts';
import { identityOf, onIntent } from '../intent.ts';
import type { GameSocket } from '../types.ts';

/** Joining / peeking is costlier than playing: room codes are worth brute-forcing. */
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

  onIntent(socket, CLIENT_EVENTS.roomPeek, roomPeekSchema, JOIN_COST, (payload) =>
    peekRoom(ctx, payload),
  );

  onIntent(socket, CLIENT_EVENTS.roomLeave, emptySchema, 1, () => {
    leaveRoom(ctx, identityOf(socket), socket.id);
    delete socket.data.identity;
  });

  onIntent(socket, CLIENT_EVENTS.lobbyAvatar, lobbyAvatarSchema, 1, ({ avatar }) =>
    changeAvatar(ctx, identityOf(socket), avatar),
  );

  onIntent(socket, CLIENT_EVENTS.lobbyKick, lobbyKickSchema, 1, ({ playerId }) =>
    kickPlayer(ctx, identityOf(socket), playerId),
  );
}
