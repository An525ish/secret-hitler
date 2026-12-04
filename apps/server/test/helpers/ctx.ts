import { createSeededRng, type RoomClosedReason } from '@secret-hitler/core';
import { createRoom, joinRoom } from '../../src/services/rooms.ts';
import { createMemoryStore } from '../../src/store/roomStore.ts';
import type { Ctx, Identity, Limits, Room } from '../../src/types/index.ts';
import { setLogSilent } from '../../src/utils/logger.ts';

setLogSilent(true);

export interface TestCtx {
  ctx: Ctx;
  /** Every broadcast, in order. */
  changes: { code: string; version: number }[];
  closed: { connectionId: string; reason: RoomClosedReason }[];
  watched: { connectionId: string; code: string }[];
  roomsClosed: string[];
}

export function makeCtx(limits: Partial<Limits> = {}): TestCtx {
  const changes: TestCtx['changes'] = [];
  const closed: TestCtx['closed'] = [];
  const watched: TestCtx['watched'] = [];
  const roomsClosed: string[] = [];
  const ctx: Ctx = {
    store: createMemoryStore(),
    notify: {
      roomChanged: (room) => changes.push({ code: room.code, version: room.version }),
      connectionClosed: (connectionId, reason) => closed.push({ connectionId, reason }),
      watch: (connectionId, room) => watched.push({ connectionId, code: room.code }),
      roomClosed: (code) => roomsClosed.push(code),
    },
    rng: createSeededRng(1),
    limits: {
      maxRooms: 10,
      graceMs: 1_000,
      idleMs: 5_000,
      rate: { capacity: 1_000, refillPerSec: 1_000 },
      ...limits,
    },
  };
  return { ctx, changes, closed, watched, roomsClosed };
}

export interface SeededPlayer extends Identity {
  seatToken: string;
  connectionId: string;
}

/** Creates a room with `count` connected players. players[0] is host. */
export function seedRoom(ctx: Ctx, count: number): { room: Room; players: SeededPlayer[] } {
  const host = createRoom(ctx, { name: 'Player 0', avatar: 0 }, 'conn-0');
  const players: SeededPlayer[] = [{ ...host, connectionId: 'conn-0' }];
  for (let i = 1; i < count; i++) {
    const joined = joinRoom(ctx, { code: host.code, name: `Player ${i}`, avatar: i }, `conn-${i}`);
    players.push({ ...joined, connectionId: `conn-${i}` });
  }
  return { room: ctx.store.get(host.code)!, players };
}
