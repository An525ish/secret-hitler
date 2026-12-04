import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { startGame } from '../../../src/services/game.ts';
import { buildRoomView } from '../../../src/socket/emit.ts';
import { makeCtx, seedRoom } from '../../helpers/ctx.ts';

describe('buildRoomView', () => {
  it('never includes seat tokens or connection ids', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    for (const seat of room.seats) {
      const json = JSON.stringify(buildRoomView(room, seat));
      for (const p of players) {
        assert.ok(!json.includes(p.seatToken), 'token leaked');
        assert.ok(!json.includes(p.connectionId), 'connection id leaked');
      }
    }
  });

  it('projects the game for each seat: own role visible, viewer set correctly', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 5);
    startGame(ctx, players[0]!);
    room.seats.forEach((seat, i) => {
      const view = buildRoomView(room, seat);
      assert.equal(view.youId, seat.id);
      assert.equal(view.game?.viewerId, seat.id);
      assert.equal(view.game!.players[i]!.role, room.game!.players[i]!.role);
    });
  });

  it('lobby view: no game, host and connection status shown', () => {
    const { ctx } = makeCtx();
    const { room, players } = seedRoom(ctx, 2);
    room.seats[1]!.connectionId = null;
    const view = buildRoomView(room, room.seats[0]!);
    assert.equal(view.game, null);
    assert.equal(view.hostId, players[0]!.playerId);
    assert.deepEqual(
      view.seats.map((s) => [s.name, s.connected]),
      [
        ['Player 0', true],
        ['Player 1', false],
      ],
    );
  });
});
