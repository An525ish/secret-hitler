import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { startGame } from '../../../src/services/game.ts';
import { disconnect, sweepIdleRooms } from '../../../src/services/presence.ts';
import { joinRoom } from '../../../src/services/rooms.ts';
import { makeCtx, seedRoom } from '../../helpers/ctx.ts';

const GRACE = 1_000;

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
afterEach(() => mock.timers.reset());

describe('disconnect', () => {
  it('marks the seat away and broadcasts', () => {
    const { ctx, changes } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    const before = changes.length;
    disconnect(ctx, players[1]!, players[1]!.connectionId);
    assert.equal(room.seats[1]!.connectionId, null);
    assert.equal(changes.length, before + 1);
  });

  it('ignores a stale connection after the seat moved to a new one', () => {
    const { ctx, changes } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    joinRoom(
      ctx,
      { code: room.code, name: 'Player 1', avatar: 1, seatToken: players[1]!.seatToken },
      'tab-2',
    );
    const before = changes.length;
    disconnect(ctx, players[1]!, players[1]!.connectionId);
    assert.equal(room.seats[1]!.connectionId, 'tab-2');
    assert.equal(changes.length, before);
  });

  it('ignores unknown rooms and seats', () => {
    const { ctx } = makeCtx();
    assert.doesNotThrow(() => disconnect(ctx, { code: 'NONE', playerId: 'x' }, 'c'));
  });
});

describe('grace period: lobby', () => {
  it('frees the seat after the grace period', () => {
    const { ctx } = makeCtx({ graceMs: GRACE });
    const { room, players } = seedRoom(ctx, 3);
    disconnect(ctx, players[1]!, players[1]!.connectionId);
    mock.timers.tick(GRACE - 1);
    assert.equal(room.seats.length, 3);
    mock.timers.tick(1);
    assert.equal(room.seats.length, 2);
  });

  it('reconnecting within the grace period keeps the seat', () => {
    const { ctx } = makeCtx({ graceMs: GRACE });
    const { room, players } = seedRoom(ctx, 3);
    disconnect(ctx, players[1]!, players[1]!.connectionId);
    mock.timers.tick(GRACE / 2);
    joinRoom(
      ctx,
      { code: room.code, name: 'Player 1', avatar: 1, seatToken: players[1]!.seatToken },
      'c-back',
    );
    mock.timers.tick(GRACE * 2);
    assert.equal(room.seats.length, 3);
    assert.equal(room.graceTimers.size, 0);
  });

  it('host timing out hands host to a connected player', () => {
    const { ctx } = makeCtx({ graceMs: GRACE });
    const { room, players } = seedRoom(ctx, 3);
    disconnect(ctx, players[0]!, players[0]!.connectionId);
    mock.timers.tick(GRACE);
    assert.equal(room.hostId, players[1]!.playerId);
  });

  it('room is deleted when the last seat times out', () => {
    const { ctx } = makeCtx({ graceMs: GRACE });
    const { room, players } = seedRoom(ctx, 2);
    for (const p of players) disconnect(ctx, p, p.connectionId);
    mock.timers.tick(GRACE);
    assert.equal(ctx.store.get(room.code), undefined);
  });
});

describe('grace period: mid-game', () => {
  it('keeps the seat in the game', () => {
    const { ctx } = makeCtx({ graceMs: GRACE });
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    disconnect(ctx, players[2]!, players[2]!.connectionId);
    mock.timers.tick(GRACE * 3);
    assert.equal(room.seats.length, 5);
  });

  it('hands host over so someone can still end the game', () => {
    const { ctx } = makeCtx({ graceMs: GRACE });
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    disconnect(ctx, players[0]!, players[0]!.connectionId);
    mock.timers.tick(GRACE);
    assert.equal(room.hostId, players[1]!.playerId);
  });

  it('keeps host if nobody else is connected', () => {
    const { ctx } = makeCtx({ graceMs: GRACE });
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    for (const p of players) disconnect(ctx, p, p.connectionId);
    mock.timers.tick(GRACE);
    assert.equal(room.hostId, players[0]!.playerId);
  });
});

describe('sweepIdleRooms', () => {
  it('deletes rooms nobody has been connected to for idleMs', () => {
    const { ctx } = makeCtx({ graceMs: 60_000, idleMs: 5_000 });
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    for (const p of players) disconnect(ctx, p, p.connectionId);

    sweepIdleRooms(ctx, Date.now() + 4_999);
    assert.ok(ctx.store.get(room.code));
    sweepIdleRooms(ctx, Date.now() + 5_000);
    assert.equal(ctx.store.get(room.code), undefined);
  });

  it('never deletes a room with someone connected, however quiet', () => {
    const { ctx } = makeCtx({ idleMs: 5_000 });
    const { room } = seedRoom(ctx, 2);
    sweepIdleRooms(ctx, Date.now() + 1_000_000);
    assert.ok(ctx.store.get(room.code));
  });
});
