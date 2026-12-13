import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { closeRoomByAdmin, listRooms, liveCounts } from '../../../src/services/admin.ts';
import { playAction, startGame } from '../../../src/services/game.ts';
import { disconnect } from '../../../src/services/presence.ts';
import { ServiceError } from '../../../src/utils/errors.ts';
import { makeCtx, seedRoom } from '../../helpers/ctx.ts';

const serviceError = (code: string) => (e: unknown) => e instanceof ServiceError && e.code === code;

describe('listRooms', () => {
  it('shows each room with its players, and never a seat token or connection id', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 3);
    disconnect(ctx, players[2]!, players[2]!.connectionId);

    const [listed] = listRooms(ctx);
    assert.equal(listed?.code, room.code);
    assert.equal(listed?.phase, 'lobby');
    assert.equal(listed?.policies, null);
    assert.equal(listed?.createdAt, room.createdAt);
    assert.deepEqual(listed?.players, [
      { name: 'Player 0', avatar: 0, connected: true, host: true },
      { name: 'Player 1', avatar: 1, connected: true, host: false },
      { name: 'Player 2', avatar: 2, connected: false, host: false },
    ]);
    const json = JSON.stringify(listRooms(ctx));
    for (const p of players) {
      assert.ok(!json.includes(p.seatToken), 'no seat token');
      assert.ok(!json.includes(p.connectionId), 'no connection id');
    }
  });

  it('shows the phase and enacted policies once a game runs, most recently active first', () => {
    const { ctx } = makeCtx();
    const quiet = seedRoom(ctx, 1).room;
    const busy = seedRoom(ctx, 5);
    quiet.lastActivity = 0;
    startGame(ctx, busy.players[0]!);

    const [first, second] = listRooms(ctx);
    assert.equal(first?.code, busy.room.code);
    assert.equal(first?.phase, 'nominating');
    assert.deepEqual(first?.policies, { liberal: 0, fascist: 0 });
    assert.equal(second?.code, quiet.code);
  });
});

describe('liveCounts', () => {
  it('counts rooms, running games, seats and connected seats', () => {
    const { ctx } = makeCtx();
    seedRoom(ctx, 2);
    const game = seedRoom(ctx, 5);
    startGame(ctx, game.players[0]!);
    disconnect(ctx, game.players[4]!, game.players[4]!.connectionId);

    assert.deepEqual(liveCounts(ctx, 9), {
      sockets: 9,
      rooms: 2,
      games: 1,
      seated: 7,
      connected: 6,
    });
  });
});

describe('closeRoomByAdmin', () => {
  it('tells everyone connected why, then removes the room', () => {
    const { ctx, closed } = makeCtx();
    const { room, players } = seedRoom(ctx, 3);
    disconnect(ctx, players[1]!, players[1]!.connectionId);

    closeRoomByAdmin(ctx, room.code);
    assert.equal(ctx.store.get(room.code), undefined);
    assert.deepEqual(closed, [
      { connectionId: 'conn-0', reason: 'closedByAdmin' },
      { connectionId: 'conn-2', reason: 'closedByAdmin' },
    ]);
  });

  it('an unknown code is roomNotFound', () => {
    const { ctx } = makeCtx();
    assert.throws(() => closeRoomByAdmin(ctx, 'ZZZZ'), serviceError('roomNotFound'));
  });
});

describe('counters', () => {
  it('rooms created, games started and how each game ended reach the metrics', () => {
    const { ctx, counted } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);

    const [president, chancellor] = [players[0]!, players[1]!];
    room.game!.board.liberal = 4;
    room.game!.sessions.push({
      presidentId: president.playerId,
      chancellorId: chancellor.playerId,
      presidentHand: ['liberal', 'liberal', 'liberal'],
      chancellorHand: ['liberal', 'liberal'],
      enacted: null,
      claims: {},
    });
    room.game!.turn = {
      phase: 'legislativeChancellor',
      presidentId: president.playerId,
      chancellorId: chancellor.playerId,
      hand: ['liberal', 'liberal'],
      vetoRejected: false,
    };
    playAction(ctx, chancellor, { type: 'discard', index: 0 });

    assert.equal(room.game!.turn.phase, 'gameOver');
    assert.deepEqual(counted, ['roomCreated', 'gameStarted', 'gameFinished:liberalPolicies']);
  });
});
