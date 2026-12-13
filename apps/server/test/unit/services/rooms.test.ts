import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createRoom,
  joinRoom,
  kickPlayer,
  leaveRoom,
  peekRoom,
} from '../../../src/services/rooms.ts';
import { startGame } from '../../../src/services/game.ts';
import { ServiceError } from '../../../src/utils/errors.ts';
import { makeCtx, seedRoom } from '../../helpers/ctx.ts';

const serviceError = (code: string) => (e: unknown) => e instanceof ServiceError && e.code === code;

describe('createRoom', () => {
  it('creates a room with the creator as connected host and broadcasts once', () => {
    const { ctx, changes } = makeCtx();
    const result = createRoom(ctx, { name: 'Ana', avatar: 3 }, 'c1');
    const room = ctx.store.get(result.code)!;
    assert.match(result.code, /^[A-HJ-NP-Z]{4}$/);
    assert.match(result.seatToken, /^[a-f0-9]{32}$/);
    assert.equal(room.hostId, result.playerId);
    assert.deepEqual(
      room.seats.map((s) => [s.name, s.avatar, s.connectionId]),
      [['Ana', 3, 'c1']],
    );
    assert.equal(room.game, null);
    assert.deepEqual(changes, [{ code: result.code, version: 1 }]);
  });

  it('refuses new rooms at the room cap', () => {
    const { ctx } = makeCtx({ maxRooms: 2 });
    createRoom(ctx, { name: 'A', avatar: 0 }, 'c1');
    createRoom(ctx, { name: 'B', avatar: 0 }, 'c2');
    assert.throws(
      () => createRoom(ctx, { name: 'C', avatar: 0 }, 'c3'),
      serviceError('serverBusy'),
    );
  });
});

describe('peekRoom', () => {
  it('returns every seated name, character and the host, nothing else', () => {
    const { ctx } = makeCtx();
    const host = createRoom(ctx, { name: 'Ana', avatar: 4 }, 'c1');
    joinRoom(ctx, { code: host.code, name: 'Ben', avatar: 7 }, 'c2');
    assert.deepEqual(peekRoom(ctx, { code: host.code }), {
      code: host.code,
      playing: false,
      seats: [
        { name: 'Ana', avatar: 4, host: true },
        { name: 'Ben', avatar: 7, host: false },
      ],
    });
  });

  it('says when a game is running, and not once it is over', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    assert.equal(peekRoom(ctx, { code: room.code }).playing, true);
    room.game!.turn = { phase: 'gameOver', winner: 'liberal', reason: 'liberalPolicies' };
    assert.equal(peekRoom(ctx, { code: room.code }).playing, false);
  });

  it('unknown room code', () => {
    const { ctx } = makeCtx();
    assert.throws(() => peekRoom(ctx, { code: 'ZZZZ' }), serviceError('roomNotFound'));
  });
});

describe('joinRoom: new seat', () => {
  it('adds a seat in join order', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 3);
    assert.deepEqual(
      room.seats.map((s) => s.name),
      ['Player 0', 'Player 1', 'Player 2'],
    );
  });

  it('unknown room code', () => {
    const { ctx } = makeCtx();
    assert.throws(
      () => joinRoom(ctx, { code: 'ZZZZ', name: 'A', avatar: 0 }, 'c'),
      serviceError('roomNotFound'),
    );
  });

  it('names are unique per room, case-insensitive', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 1);
    assert.throws(
      () => joinRoom(ctx, { code: room.code, name: 'player 0', avatar: 1 }, 'c'),
      serviceError('nameTaken'),
    );
  });

  it('room is full at 10 seats', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 10);
    assert.throws(
      () => joinRoom(ctx, { code: room.code, name: 'Late', avatar: 0 }, 'c'),
      serviceError('roomFull'),
    );
  });

  it('cannot take a new seat while a game is running', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    assert.throws(
      () => joinRoom(ctx, { code: room.code, name: 'Late', avatar: 0 }, 'c'),
      serviceError('gameInProgress'),
    );
  });

  it('can join after a game ends, ready for the next one', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    room.game!.turn = { phase: 'gameOver', winner: 'liberal', reason: 'liberalPolicies' };
    joinRoom(ctx, { code: room.code, name: 'Next', avatar: 0 }, 'c');
    assert.equal(room.seats.length, 6);
  });
});

describe('joinRoom: reclaiming a seat with its token', () => {
  it('returns the same seat and reconnects it', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    const p1 = players[1]!;
    room.seats[1]!.connectionId = null;
    const again = joinRoom(
      ctx,
      { code: room.code, name: 'Player 1', avatar: 1, seatToken: p1.seatToken },
      'c-new',
    );
    assert.deepEqual(again, {
      code: room.code,
      playerId: p1.playerId,
      seatToken: p1.seatToken,
      avatar: 1,
    });
    assert.equal(room.seats.length, 2);
    assert.equal(room.seats[1]!.connectionId, 'c-new');
  });

  it('a second tab takes over and the old connection is told why', () => {
    const { ctx, closed } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    const p1 = players[1]!;
    joinRoom(
      ctx,
      { code: room.code, name: 'Player 1', avatar: 1, seatToken: p1.seatToken },
      'tab-2',
    );
    assert.deepEqual(closed, [{ connectionId: p1.connectionId, reason: 'openedElsewhere' }]);
  });

  it('works mid-game even though new seats are closed', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    const p2 = players[2]!;
    const again = joinRoom(
      ctx,
      { code: room.code, name: 'X', avatar: 9, seatToken: p2.seatToken },
      'c-new',
    );
    assert.equal(again.playerId, p2.playerId);
    assert.equal(room.seats[2]!.name, 'Player 2', 'names are frozen once a game exists');
  });

  it('may update name and avatar in the lobby, unless the name is taken', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    const token = players[1]!.seatToken;
    joinRoom(ctx, { code: room.code, name: 'Renamed', avatar: 7, seatToken: token }, 'c');
    assert.deepEqual([room.seats[1]!.name, room.seats[1]!.avatar], ['Renamed', 7]);
    joinRoom(ctx, { code: room.code, name: 'Player 0', avatar: 7, seatToken: token }, 'c');
    assert.equal(room.seats[1]!.name, 'Renamed');
  });

  it('an unknown token becomes the new seat token', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 2);
    const result = joinRoom(
      ctx,
      { code: room.code, name: 'New', avatar: 0, seatToken: 'f'.repeat(32) },
      'c',
    );
    assert.equal(room.seats.length, 3);
    assert.equal(result.seatToken, 'f'.repeat(32));
  });

  it('a join retried after its ack was lost lands in the same seat, not nameTaken', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 2);
    const payload = { code: room.code, name: 'Sam', avatar: 0, seatToken: 'a'.repeat(32) };
    const first = joinRoom(ctx, payload, 'c-lost');
    room.seats.at(-1)!.connectionId = null;
    const retry = joinRoom(ctx, payload, 'c-retry');
    assert.equal(retry.playerId, first.playerId);
    assert.equal(room.seats.length, 3);
    assert.equal(room.seats.at(-1)!.connectionId, 'c-retry');
  });
});

describe('joinRoom: characters are unique in a room', () => {
  const avatars = (room: { seats: { avatar: number }[] }) => room.seats.map((s) => s.avatar);

  it('keeps a free character', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 2);
    const result = joinRoom(ctx, { code: room.code, name: 'Ben', avatar: 7 }, 'c');
    assert.deepEqual(avatars(room), [0, 1, 7]);
    assert.equal(result.avatar, 7);
  });

  it('a taken character is swapped for the first free one', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 1);
    joinRoom(ctx, { code: room.code, name: 'Ben', avatar: 2 }, 'c1');
    const result = joinRoom(ctx, { code: room.code, name: 'Cy', avatar: 2 }, 'c2');
    assert.deepEqual(avatars(room), [0, 2, 1]);
    assert.equal(result.avatar, 1, 'the ack says which character you got');
  });

  it('a full room of joins asking for the same character never shares one', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 1);
    for (let i = 1; i < 10; i++) {
      joinRoom(ctx, { code: room.code, name: `Same ${i}`, avatar: 0 }, `c${i}`);
    }
    assert.equal(new Set(avatars(room)).size, 10);
    assert.deepEqual(avatars(room), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('a returning seat keeps its own character when it asks for a taken one', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 3);
    const result = joinRoom(
      ctx,
      { code: room.code, name: 'Player 1', avatar: 2, seatToken: players[1]!.seatToken },
      'c-new',
    );
    assert.deepEqual(avatars(room), [0, 1, 2]);
    assert.equal(result.avatar, 1);
  });
});

describe('leaveRoom', () => {
  it('lobby: frees the seat', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 3);
    leaveRoom(ctx, players[1]!, players[1]!.connectionId);
    assert.deepEqual(
      room.seats.map((s) => s.name),
      ['Player 0', 'Player 2'],
    );
  });

  it('host leaving hands host to the next connected seat', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 3);
    room.seats[1]!.connectionId = null;
    leaveRoom(ctx, players[0]!, players[0]!.connectionId);
    assert.equal(room.hostId, players[2]!.playerId);
  });

  it('last player leaving deletes the room', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 1);
    leaveRoom(ctx, players[0]!, players[0]!.connectionId);
    assert.equal(ctx.store.get(room.code), undefined);
  });

  it('mid-game: keeps the seat so the game can finish', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    leaveRoom(ctx, players[3]!, players[3]!.connectionId);
    assert.equal(room.seats.length, 5);
    assert.equal(room.seats[3]!.connectionId, null);
  });

  it('rejects identities that are not in the room', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 1);
    assert.throws(
      () => leaveRoom(ctx, { code: room.code, playerId: 'ghost' }, 'c'),
      serviceError('notInRoom'),
    );
    assert.throws(
      () => leaveRoom(ctx, { code: 'NONE', playerId: 'ghost' }, 'c'),
      serviceError('notInRoom'),
    );
  });
});

describe('kickPlayer', () => {
  it('host removes a player, whose connection is told', () => {
    const { ctx, closed } = makeCtx();
    const { room, players } = seedRoom(ctx, 3);
    kickPlayer(ctx, players[0]!, players[2]!.playerId);
    assert.equal(room.seats.length, 2);
    assert.deepEqual(closed, [{ connectionId: players[2]!.connectionId, reason: 'kicked' }]);
  });

  it('only the host can kick', () => {
    const { ctx } = makeCtx();
    const { players } = seedRoom(ctx, 3);
    assert.throws(
      () => kickPlayer(ctx, players[1]!, players[2]!.playerId),
      serviceError('notHost'),
    );
  });

  it('cannot kick self or unknown players', () => {
    const { ctx } = makeCtx();
    const { players } = seedRoom(ctx, 2);
    assert.throws(
      () => kickPlayer(ctx, players[0]!, players[0]!.playerId),
      serviceError('invalidTarget'),
    );
    assert.throws(() => kickPlayer(ctx, players[0]!, 'ghost'), serviceError('invalidTarget'));
  });

  it('cannot kick a player out of a running game', () => {
    const { ctx } = makeCtx();
    const { players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    assert.throws(
      () => kickPlayer(ctx, players[0]!, players[1]!.playerId),
      serviceError('gameInProgress'),
    );
  });
});
