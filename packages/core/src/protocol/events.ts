import type { z } from 'zod';
import type { EngineErrorCode, PlayerId } from '../engine/types.ts';
import type {
  emptySchema,
  gameActionSchema,
  lobbyAvatarSchema,
  lobbyCallSchema,
  lobbyKickSchema,
  roomCreateSchema,
  roomJoinSchema,
  roomPeekSchema,
} from './schemas.ts';
import type { RoomView } from './view.ts';

export const CLIENT_EVENTS = {
  roomCreate: 'room:create',
  roomJoin: 'room:join',
  roomPeek: 'room:peek',
  roomLeave: 'room:leave',
  lobbyAvatar: 'lobby:avatar',
  lobbyCall: 'lobby:call',
  lobbyKick: 'lobby:kick',
  gameStart: 'game:start',
  gameAction: 'game:action',
  gameEnd: 'game:end',
} as const;

export const SERVER_EVENTS = {
  roomView: 'room:view',
  roomClosed: 'room:closed',
} as const;

export type ClientEvent = (typeof CLIENT_EVENTS)[keyof typeof CLIENT_EVENTS];
export type ServerEvent = (typeof SERVER_EVENTS)[keyof typeof SERVER_EVENTS];

export type ErrorCode =
  | EngineErrorCode
  | 'invalidPayload'
  | 'roomNotFound'
  | 'roomFull'
  | 'nameTaken'
  | 'avatarTaken'
  | 'gameInProgress'
  | 'notEnoughPlayers'
  | 'noGame'
  | 'notHost'
  | 'notInRoom'
  | 'serverBusy'
  | 'rateLimited'
  | 'internal';

export type Ack<T = undefined> = { ok: true; data: T } | { ok: false; code: ErrorCode };

export interface JoinResult {
  code: string;
  playerId: PlayerId;
  /** Keep it to reclaim this seat after a refresh. Never shown to other players. */
  seatToken: string;
  /** The seat's character: the one asked for, unless another seat already had it. */
  avatar: number;
}

/** Public names and characters already seated. No tokens, roles, or connection ids. */
export interface PeekResult {
  code: string;
  /** A game is running: new players can't join until it ends. */
  playing: boolean;
  seats: readonly { name: string; avatar: number; host: boolean }[];
}

/** Why the server stopped sending this connection views. Rooms are in memory: a restart ends them. */
export type RoomClosedReason = 'kicked' | 'openedElsewhere' | 'serverRestart' | 'closedByAdmin';

type Intent<S extends z.ZodType, R = undefined> = (
  payload: z.input<S>,
  ack: (result: Ack<R>) => void,
) => void;

/** Typed Socket.IO event maps. The server still parses every payload; these are for the client. */
export interface ClientToServerEvents {
  [CLIENT_EVENTS.roomCreate]: Intent<typeof roomCreateSchema, JoinResult>;
  [CLIENT_EVENTS.roomJoin]: Intent<typeof roomJoinSchema, JoinResult>;
  [CLIENT_EVENTS.roomPeek]: Intent<typeof roomPeekSchema, PeekResult>;
  [CLIENT_EVENTS.roomLeave]: Intent<typeof emptySchema>;
  [CLIENT_EVENTS.lobbyAvatar]: Intent<typeof lobbyAvatarSchema>;
  [CLIENT_EVENTS.lobbyCall]: Intent<typeof lobbyCallSchema>;
  [CLIENT_EVENTS.lobbyKick]: Intent<typeof lobbyKickSchema>;
  [CLIENT_EVENTS.gameStart]: Intent<typeof emptySchema>;
  [CLIENT_EVENTS.gameAction]: Intent<typeof gameActionSchema>;
  [CLIENT_EVENTS.gameEnd]: Intent<typeof emptySchema>;
}

/** Payload and ack type per intent, for typed request helpers on the client. */
export type IntentPayload<E extends ClientEvent> = Parameters<ClientToServerEvents[E]>[0];
export type IntentResult<E extends ClientEvent> = Parameters<
  Parameters<ClientToServerEvents[E]>[1]
>[0];

export interface ServerToClientEvents {
  [SERVER_EVENTS.roomView]: (view: RoomView) => void;
  [SERVER_EVENTS.roomClosed]: (payload: { reason: RoomClosedReason }) => void;
}
