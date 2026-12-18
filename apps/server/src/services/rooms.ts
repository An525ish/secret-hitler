import {
  MAX_PLAYERS,
  type JoinResult,
  type PeekResult,
  type PlayerId,
  type RoomCreatePayload,
  type RoomJoinPayload,
  type RoomPeekPayload,
} from '@secret-hitler/core';
import type { Ctx, Identity, Room, Seat } from '../types/index.ts';
import { ServiceError } from '../utils/errors.ts';
import { newPlayerId, newRoomCode, newSeatToken, tokensEqual } from '../utils/ids.ts';
import { logger } from '../utils/logger.ts';
import { avatarTaken, freeAvatar } from './characters.ts';
import { disconnect } from './presence.ts';
import {
  clearGrace,
  closeRoom,
  commit,
  gameActive,
  inActiveGame,
  removeSeat,
  requireHost,
  roomFor,
  seatFor,
} from './shared.ts';

const CODE_ATTEMPTS = 20;

export function createRoom(ctx: Ctx, payload: RoomCreatePayload, connectionId: string): JoinResult {
  if (ctx.store.size >= ctx.limits.maxRooms) throw new ServiceError('serverBusy');
  const seat = newSeat(payload, connectionId);
  const now = Date.now();
  const room: Room = {
    code: uniqueCode(ctx),
    hostId: seat.id,
    callUrl: null,
    seats: [seat],
    game: null,
    version: 0,
    createdAt: now,
    lastActivity: now,
    graceTimers: new Map(),
  };
  ctx.store.set(room);
  ctx.metrics.roomCreated();
  logger.info('room created', { code: room.code });
  commit(ctx, room);
  return joinResult(room, seat);
}

/** Public lobby roster for the join form. No seat taken, no secrets. */
export function peekRoom(ctx: Ctx, payload: RoomPeekPayload): PeekResult {
  const room = ctx.store.get(payload.code);
  if (!room) throw new ServiceError('roomNotFound');
  return {
    code: room.code,
    playing: gameActive(room),
    seats: room.seats.map((s) => ({ name: s.name, avatar: s.avatar, host: s.id === room.hostId })),
  };
}

/**
 * New seat, or reclaim an existing one with its seat token (refresh, second tab, network drop).
 * The client picks the token before its first join, so a join whose ack was lost is just retried:
 * the same token lands in the same seat instead of colliding with it on the name.
 */
export function joinRoom(ctx: Ctx, payload: RoomJoinPayload, connectionId: string): JoinResult {
  const room = ctx.store.get(payload.code);
  if (!room) throw new ServiceError('roomNotFound');

  const token = payload.seatToken;
  const returning = token ? room.seats.find((s) => tokensEqual(s.token, token)) : undefined;
  const seat = returning ?? addSeat(room, payload);

  if (returning && !room.game) {
    if (!nameTaken(room, payload.name, seat.id)) seat.name = payload.name;
    if (!avatarTaken(room, payload.avatar, seat.id)) seat.avatar = payload.avatar;
  }
  if (seat.connectionId && seat.connectionId !== connectionId) {
    ctx.notify.connectionClosed(seat.connectionId, 'openedElsewhere');
  }
  seat.connectionId = connectionId;
  clearGrace(room, seat.id);

  commit(ctx, room);
  return joinResult(room, seat);
}

/** Lobby: seat is freed. Mid-game: same as a disconnect, so the game can still finish. */
export function leaveRoom(ctx: Ctx, identity: Identity, connectionId: string): void {
  const room = roomFor(ctx, identity);
  seatFor(room, identity.playerId);
  if (inActiveGame(room, identity.playerId)) return disconnect(ctx, identity, connectionId);

  removeSeat(room, identity.playerId);
  if (room.seats.length === 0) return closeRoom(ctx, room, 'empty');
  commit(ctx, room);
}

/** `leaveRoom` for a seat this connection is moving away from. Quiet if it is gone or taken over. */
export function releaseSeat(ctx: Ctx, identity: Identity, connectionId: string): void {
  const seat = ctx.store.get(identity.code)?.seats.find((s) => s.id === identity.playerId);
  if (seat?.connectionId === connectionId) leaveRoom(ctx, identity, connectionId);
}

export function kickPlayer(ctx: Ctx, identity: Identity, targetId: PlayerId): void {
  const room = roomFor(ctx, identity);
  requireHost(room, identity.playerId);
  const target = room.seats.find((s) => s.id === targetId);
  if (!target || target.id === identity.playerId) throw new ServiceError('invalidTarget');
  if (inActiveGame(room, targetId)) throw new ServiceError('gameInProgress');

  removeSeat(room, targetId);
  if (target.connectionId) ctx.notify.connectionClosed(target.connectionId, 'kicked');
  commit(ctx, room);
}

function addSeat(room: Room, payload: RoomJoinPayload): Seat {
  if (gameActive(room)) throw new ServiceError('gameInProgress');
  if (room.seats.length >= MAX_PLAYERS) throw new ServiceError('roomFull');
  if (nameTaken(room, payload.name)) throw new ServiceError('nameTaken');
  const seat = newSeat(
    { name: payload.name, avatar: freeAvatar(room, payload.avatar) },
    null,
    payload.seatToken,
  );
  room.seats.push(seat);
  return seat;
}

function joinResult(room: Room, seat: Seat): JoinResult {
  return { code: room.code, playerId: seat.id, seatToken: seat.token, avatar: seat.avatar };
}

function newSeat(
  payload: { name: string; avatar: number },
  connectionId: string | null,
  token: string = newSeatToken(),
): Seat {
  return {
    id: newPlayerId(),
    name: payload.name,
    avatar: payload.avatar,
    token,
    connectionId,
  };
}

function nameTaken(room: Room, name: string, exceptId?: PlayerId): boolean {
  const wanted = name.toLocaleLowerCase();
  return room.seats.some((s) => s.id !== exceptId && s.name.toLocaleLowerCase() === wanted);
}

function uniqueCode(ctx: Ctx): string {
  for (let i = 0; i < CODE_ATTEMPTS; i++) {
    const code = newRoomCode();
    if (!ctx.store.get(code)) return code;
  }
  throw new ServiceError('serverBusy');
}
