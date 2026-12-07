import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { changeAvatar, freeAvatar } from '../../../src/services/characters.ts';
import { startGame } from '../../../src/services/game.ts';
import { joinRoom } from '../../../src/services/rooms.ts';
import { ServiceError } from '../../../src/utils/errors.ts';
import { makeCtx, seedRoom } from '../../helpers/ctx.ts';

const serviceError = (code: string) => (e: unknown) => e instanceof ServiceError && e.code === code;

describe('freeAvatar', () => {
  it('the wanted character if free, else the lowest free one', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 1);
    joinRoom(ctx, { code: room.code, name: 'Ben', avatar: 2 }, 'c');
    assert.equal(freeAvatar(room, 5), 5);
    assert.equal(freeAvatar(room, 2), 1);
    assert.equal(freeAvatar(room, 0), 1);
  });
});

describe('changeAvatar', () => {
  it('switches to a free character and broadcasts', () => {
    const { ctx, changes } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    const before = changes.length;
    changeAvatar(ctx, players[1]!, 5);
    assert.equal(room.seats[1]!.avatar, 5);
    assert.equal(changes.length, before + 1);
  });

  it("refuses another seat's character with avatarTaken and changes nothing", () => {
    const { ctx, changes } = makeCtx();
    const { room, players } = seedRoom(ctx, 3);
    const before = changes.length;
    assert.throws(() => changeAvatar(ctx, players[1]!, 2), serviceError('avatarTaken'));
    assert.deepEqual(
      room.seats.map((s) => s.avatar),
      [0, 1, 2],
    );
    assert.equal(changes.length, before);
  });

  it('picking the one you have is a no-op', () => {
    const { ctx, changes } = makeCtx();
    const { players } = seedRoom(ctx, 2);
    const before = changes.length;
    changeAvatar(ctx, players[1]!, 1);
    assert.equal(changes.length, before);
  });

  it('is frozen once a game exists', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    assert.throws(() => changeAvatar(ctx, players[1]!, 9), serviceError('gameInProgress'));
    assert.equal(room.seats[1]!.avatar, 1);
  });

  it('rejects identities that are not in the room', () => {
    const { ctx } = makeCtx();
    const { room } = seedRoom(ctx, 1);
    assert.throws(
      () => changeAvatar(ctx, { code: room.code, playerId: 'ghost' }, 3),
      serviceError('notInRoom'),
    );
  });
});
