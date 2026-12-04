import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_EVENTS, type Ack } from '@secret-hitler/core';
import { startGame } from '../../../../src/services/game.ts';
import { registerGameHandlers } from '../../../../src/socket/handlers/game.ts';
import { registerRoomHandlers } from '../../../../src/socket/handlers/room.ts';
import { createBucket } from '../../../../src/socket/rateLimit.ts';
import type { GameSocket } from '../../../../src/socket/types.ts';
import { makeCtx, seedRoom, type TestCtx } from '../../../helpers/ctx.ts';

type Listener = (payload: unknown, ack: (result: Ack<unknown>) => void) => void;

/** Just enough socket for the handlers: an id, data, and `on`. Intents are called directly. */
function fakeSocket(t: TestCtx, id: string) {
  const listeners = new Map<string, Listener>();
  const socket = {
    id,
    data: { bucket: createBucket(1_000, 1_000) },
    on: (event: string, fn: Listener) => listeners.set(event, fn),
  } as unknown as GameSocket;
  registerRoomHandlers(t.ctx, socket);
  registerGameHandlers(t.ctx, socket);
  const send = (event: string, payload: unknown) =>
    new Promise<Ack<unknown>>((resolve) => listeners.get(event)!(payload, resolve));
  return { socket, send };
}

describe('table:watch handler', () => {
  it('rejects payloads that fail the schema', async () => {
    const t = makeCtx();
    const { send } = fakeSocket(t, 'tv');
    for (const bad of [undefined, {}, { code: 'AB' }, { code: 1234 }]) {
      assert.deepEqual(await send(CLIENT_EVENTS.tableWatch, bad), {
        ok: false,
        code: 'invalidPayload',
      });
    }
    assert.deepEqual(t.watched, []);
  });

  it('unknown room code: roomNotFound, nothing watched', async () => {
    const t = makeCtx();
    const { send } = fakeSocket(t, 'tv');
    assert.deepEqual(await send(CLIENT_EVENTS.tableWatch, { code: 'ZZZZ' }), {
      ok: false,
      code: 'roomNotFound',
    });
    assert.deepEqual(t.watched, []);
  });

  it('watches without taking a seat or bumping the room', async () => {
    const t = makeCtx();
    const { room } = seedRoom(t.ctx, 5);
    const before = { seats: room.seats.length, version: room.version };
    const { socket, send } = fakeSocket(t, 'tv');

    const ack = await send(CLIENT_EVENTS.tableWatch, { code: room.code.toLowerCase() });
    assert.deepEqual(ack, { ok: true, data: undefined });
    assert.deepEqual(t.watched, [{ connectionId: 'tv', code: room.code }]);
    assert.equal(socket.data.identity, undefined);
    assert.equal(room.seats.length, before.seats);
    assert.equal(room.version, before.version);
  });

  it('a watcher cannot send intents', async () => {
    const t = makeCtx();
    const { room, players } = seedRoom(t.ctx, 5);
    startGame(t.ctx, players[0]!);
    const { send } = fakeSocket(t, 'tv');
    await send(CLIENT_EVENTS.tableWatch, { code: room.code });

    const denied = { ok: false, code: 'notInRoom' };
    assert.deepEqual(await send(CLIENT_EVENTS.gameAction, { type: 'vote', vote: 'ja' }), denied);
    assert.deepEqual(await send(CLIENT_EVENTS.gameEnd, {}), denied);
    assert.deepEqual(
      await send(CLIENT_EVENTS.lobbyKick, { playerId: players[1]!.playerId }),
      denied,
    );
  });

  it('switching a seated socket to watching releases its seat', async () => {
    const t = makeCtx();
    const { room, players } = seedRoom(t.ctx, 2);
    const { socket, send } = fakeSocket(t, players[1]!.connectionId);
    socket.data.identity = { code: room.code, playerId: players[1]!.playerId };

    await send(CLIENT_EVENTS.tableWatch, { code: room.code });
    assert.equal(socket.data.identity, undefined);
    assert.equal(room.seats.find((s) => s.id === players[1]!.playerId)!.connectionId, null);
  });

  it('closing a room tells its watchers', async () => {
    const t = makeCtx();
    const { room, players } = seedRoom(t.ctx, 1);
    const tv = fakeSocket(t, 'tv');
    await tv.send(CLIENT_EVENTS.tableWatch, { code: room.code });
    const host = fakeSocket(t, players[0]!.connectionId);
    host.socket.data.identity = { code: room.code, playerId: players[0]!.playerId };

    await host.send(CLIENT_EVENTS.roomLeave, {});
    assert.deepEqual(t.roomsClosed, [room.code]);
    assert.deepEqual(await tv.send(CLIENT_EVENTS.tableWatch, { code: room.code }), {
      ok: false,
      code: 'roomNotFound',
    });
  });
});
