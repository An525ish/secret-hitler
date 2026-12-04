import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EngineError, type GameActionPayload } from '@secret-hitler/core';
import { endGame, playAction, startGame } from '../../../src/services/game.ts';
import { ServiceError } from '../../../src/utils/errors.ts';
import { makeCtx, seedRoom } from '../../helpers/ctx.ts';

const serviceError = (code: string) => (e: unknown) => e instanceof ServiceError && e.code === code;

describe('startGame', () => {
  it('host starts a game with seats in join order', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    assert.equal(room.game?.turn.phase, 'nominating');
    assert.deepEqual(
      room.game!.players.map((p) => p.id),
      players.map((p) => p.playerId),
    );
  });

  it('only the host', () => {
    const { ctx } = makeCtx();
    const { players } = seedRoom(ctx, 5);
    assert.throws(() => startGame(ctx, players[1]!), serviceError('notHost'));
  });

  it('needs at least 5 players', () => {
    const { ctx } = makeCtx();
    const { players } = seedRoom(ctx, 4);
    assert.throws(() => startGame(ctx, players[0]!), serviceError('notEnoughPlayers'));
  });

  it('not while a game is running, but again after it ends', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    assert.throws(() => startGame(ctx, players[0]!), serviceError('gameInProgress'));
    room.game!.turn = { phase: 'gameOver', winner: 'fascist', reason: 'fascistPolicies' };
    startGame(ctx, players[0]!);
    assert.equal(room.game!.turn.phase, 'nominating');
  });
});

describe('playAction', () => {
  it('applies the action as the sender and broadcasts', () => {
    const { ctx, changes } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    const turn = room.game!.turn;
    assert.equal(turn.phase, 'nominating');
    const president = players.find((p) => p.playerId === turn.presidentId)!;
    const target = players.find((p) => p !== president)!;
    const before = changes.length;

    playAction(ctx, president, { type: 'nominate', chancellorId: target.playerId });
    assert.equal(room.game!.turn.phase, 'voting');
    assert.equal(changes.length, before + 1);
  });

  it('a non-President cannot nominate: the sender is always the actor', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    const turn = room.game!.turn;
    assert.equal(turn.phase, 'nominating');
    const other = players.find((p) => p.playerId !== turn.presidentId)!;
    assert.throws(
      () => playAction(ctx, other, { type: 'nominate', chancellorId: turn.presidentId }),
      (e: unknown) => e instanceof EngineError && e.code === 'notYourTurn',
    );
  });

  it('ignores an actorId smuggled into the payload, even if validation ever lets it through', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    const turn = room.game!.turn;
    assert.equal(turn.phase, 'nominating');
    const [impostor, target] = players.filter((p) => p.playerId !== turn.presidentId);
    const smuggled = {
      type: 'nominate',
      chancellorId: target!.playerId,
      actorId: turn.presidentId,
    } as GameActionPayload;
    assert.throws(
      () => playAction(ctx, impostor!, smuggled),
      (e: unknown) => e instanceof EngineError && e.code === 'notYourTurn',
    );
  });

  it('no game, no actions', () => {
    const { ctx } = makeCtx();
    const { players } = seedRoom(ctx, 5);
    assert.throws(
      () => playAction(ctx, players[0]!, { type: 'vote', vote: 'ja' }),
      serviceError('noGame'),
    );
  });

  it('failed actions do not broadcast or change state', () => {
    const { ctx, changes } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    const snapshot = structuredClone(room.game);
    const before = changes.length;
    assert.throws(() => playAction(ctx, players[0]!, { type: 'vote', vote: 'ja' }));
    assert.deepEqual(room.game, snapshot);
    assert.equal(changes.length, before);
  });
});

describe('endGame', () => {
  it('host returns everyone to the lobby', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    endGame(ctx, players[0]!);
    assert.equal(room.game, null);
    assert.equal(room.seats.length, 5);
  });

  it('only the host, and only with a game', () => {
    const { ctx } = makeCtx();
    const { players } = seedRoom(ctx, 5);
    assert.throws(() => endGame(ctx, players[0]!), serviceError('noGame'));
    startGame(ctx, players[0]!);
    assert.throws(() => endGame(ctx, players[1]!), serviceError('notHost'));
  });
});
