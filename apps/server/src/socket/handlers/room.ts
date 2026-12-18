import {
  CLIENT_EVENTS,
  emptySchema,
  lobbyAvatarSchema,
  lobbyCallSchema,
  lobbyKickSchema,
  roomCreateSchema,
  roomJoinSchema,
  roomPeekSchema,
  type JoinResult,
} from '@secret-hitler/core';
import { setCallUrl } from '../../services/call.ts';
import { changeAvatar } from '../../services/characters.ts';
import {
  createRoom,
  joinRoom,
  kickPlayer,
  leaveRoom,
  peekRoom,
  releaseSeat,
} from '../../services/rooms.ts';
import type { Ctx } from '../../types/index.ts';
import { JOIN, PLAY, identityOf, onIntent } from '../intent.ts';
import type { GameSocket } from '../types.ts';

export function registerRoomHandlers(ctx: Ctx, socket: GameSocket): void {
  /**
   * One socket holds one seat. The old seat is let go only once the new one is taken,
   * so a mistyped code doesn't cost you the seat you have.
   */
  const takeSeat = (result: JoinResult): JoinResult => {
    const previous = socket.data.identity;
    socket.data.identity = { code: result.code, playerId: result.playerId };
    const sameSeat = previous?.code === result.code && previous.playerId === result.playerId;
    if (previous && !sameSeat) releaseSeat(ctx, previous, socket.id);
    return result;
  };

  onIntent(socket, CLIENT_EVENTS.roomCreate, roomCreateSchema, JOIN, (payload) =>
    takeSeat(createRoom(ctx, payload, socket.id)),
  );

  onIntent(socket, CLIENT_EVENTS.roomJoin, roomJoinSchema, JOIN, (payload) =>
    takeSeat(joinRoom(ctx, payload, socket.id)),
  );

  onIntent(socket, CLIENT_EVENTS.roomPeek, roomPeekSchema, JOIN, (payload) =>
    peekRoom(ctx, payload),
  );

  onIntent(socket, CLIENT_EVENTS.roomLeave, emptySchema, PLAY, () => {
    leaveRoom(ctx, identityOf(socket), socket.id);
    delete socket.data.identity;
  });

  onIntent(socket, CLIENT_EVENTS.lobbyAvatar, lobbyAvatarSchema, PLAY, ({ avatar }) =>
    changeAvatar(ctx, identityOf(socket), avatar),
  );

  onIntent(socket, CLIENT_EVENTS.lobbyCall, lobbyCallSchema, PLAY, ({ url }) =>
    setCallUrl(ctx, identityOf(socket), url),
  );

  onIntent(socket, CLIENT_EVENTS.lobbyKick, lobbyKickSchema, PLAY, ({ playerId }) =>
    kickPlayer(ctx, identityOf(socket), playerId),
  );
}
