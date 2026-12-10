import type { PlayerId } from '@secret-hitler/core';
import type { Ctx, Identity, Room } from '../types/index.ts';
import { safely } from '../utils/safely.ts';
import { clearGrace, closeRoom, commit, inActiveGame, removeSeat } from './shared.ts';

/** Seat is held for `graceMs`. Ignored if the seat already moved to a newer connection. */
export function disconnect(ctx: Ctx, identity: Identity, connectionId: string): void {
  const room = ctx.store.get(identity.code);
  const seat = room?.seats.find((s) => s.id === identity.playerId);
  if (!room || !seat || seat.connectionId !== connectionId) return;

  seat.connectionId = null;
  startGrace(ctx, room, seat.id);
  commit(ctx, room);
}

function startGrace(ctx: Ctx, room: Room, playerId: PlayerId): void {
  clearGrace(room, playerId);
  const timer = setTimeout(
    safely('grace timer', () => graceExpired(ctx, room.code, playerId)),
    ctx.limits.graceMs,
  );
  timer.unref();
  room.graceTimers.set(playerId, timer);
}

/** Lobby: free the seat. Mid-game: keep the seat, but don't leave the room without a host. */
export function graceExpired(ctx: Ctx, code: string, playerId: PlayerId): void {
  const room = ctx.store.get(code);
  if (!room) return;
  room.graceTimers.delete(playerId);
  const seat = room.seats.find((s) => s.id === playerId);
  if (!seat || seat.connectionId) return;

  if (inActiveGame(room, playerId)) {
    const nextHost = room.seats.find((s) => s.connectionId);
    if (room.hostId !== playerId || !nextHost) return;
    room.hostId = nextHost.id;
    return commit(ctx, room);
  }

  removeSeat(room, playerId);
  if (room.seats.length === 0) return closeRoom(ctx, room, 'empty');
  commit(ctx, room);
}

/** Deletes rooms nobody has been connected to for `idleMs`. Run on an interval. */
export function sweepIdleRooms(ctx: Ctx, now = Date.now()): void {
  for (const room of [...ctx.store.all()]) {
    const nobodyHere = room.seats.every((s) => !s.connectionId);
    if (nobodyHere && now - room.lastActivity >= ctx.limits.idleMs) closeRoom(ctx, room, 'idle');
  }
}

/** Server going down: stop every timer and tell everyone seated. In-memory rooms end here. */
export function shutdownRooms(ctx: Ctx): void {
  for (const room of ctx.store.all()) {
    for (const timer of room.graceTimers.values()) clearTimeout(timer);
    room.graceTimers.clear();
    for (const seat of room.seats) {
      if (seat.connectionId) ctx.notify.connectionClosed(seat.connectionId, 'serverRestart');
    }
  }
}
