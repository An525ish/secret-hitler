import {
  MAX_PLAYERS,
  type JoinResult,
  type PlayerId,
  type RoomCreatePayload,
  type RoomJoinPayload,
} from '@secret-hitler/core';
import type { Ctx, Identity, Room, Seat } from '../types/index.ts';
import { ServiceError } from '../utils/errors.ts';
import { newPlayerId, newRoomCode, newSeatToken, tokensEqual } from '../utils/ids.ts';
import { logger } from '../utils/logger.ts';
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
  const room: Room = {
    code: uniqueCode(ctx),
    hostId: seat.id,
    seats: [seat],
    game: null,
    version: 0,
    lastActivity: Date.now(),
    graceTimers: new Map(),
  };
  ctx.store.set(room);
  logger.info('room created', { code: room.code });
  commit(ctx, room);
  return { code: room.code, playerId: seat.id, seatToken: seat.token };
}

/** New seat, or reclaim an existing one with its seat token (refresh, second tab, network drop). */
export function joinRoom(ctx: Ctx, payload: RoomJoinPayload, connectionId: string): JoinResult {
  const room = ctx.store.get(payload.code);
  if (!room) throw new ServiceError('roomNotFound');

  const token = payload.seatToken;
  const returning = token ? room.seats.find((s) => tokensEqual(s.token, token)) : undefined;
  const seat = returning ?? addSeat(room, payload);

  if (returning && !room.game) {
    if (!nameTaken(room, payload.name, seat.id)) seat.name = payload.name;
    seat.avatar = payload.avatar;
  }
  if (seat.connectionId && seat.connectionId !== connectionId) {
    ctx.notify.connectionClosed(seat.connectionId, 'openedElsewhere');
  }
  seat.connectionId = connectionId;
  clearGrace(room, seat.id);

  commit(ctx, room);
  return { code: room.code, playerId: seat.id, seatToken: seat.token };
}

/** Table mode: public board only. No seat, no activity bump, so it never keeps a room alive. */
export function watchRoom(ctx: Ctx, code: string, connectionId: string): void {
  const room = ctx.store.get(code);
  if (!room) throw new ServiceError('roomNotFound');
  ctx.notify.watch(connectionId, room);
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
  const seat = newSeat(payload, null);
  room.seats.push(seat);
  return seat;
}

function newSeat(payload: { name: string; avatar: number }, connectionId: string | null): Seat {
  return {
    id: newPlayerId(),
    name: payload.name,
    avatar: payload.avatar,
    token: newSeatToken(),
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
