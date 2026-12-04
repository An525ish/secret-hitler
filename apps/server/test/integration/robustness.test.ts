import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { DEFAULT_LIMITS } from '../../src/server.ts';
import {
  connectPlayer,
  disconnectAll,
  emitNoAck,
  emitRaw,
  request,
  seatPlayers,
  startServer,
  unwrap,
  type Player,
  type TestServer,
} from '../helpers/sockets.ts';

describe('robustness against bad clients', () => {
  let server: TestServer;
  const open: Player[] = [];
  before(async () => (server = await startServer()));
  after(async () => {
    disconnectAll(open);
    await server.handle.close();
  });

  async function player(): Promise<Player> {
    const p = await connectPlayer(server.url);
    open.push(p);
    return p;
  }

  it('health check responds', async () => {
    const res = await fetch(`${server.url}/healthz`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, rooms: 0 });
    assert.equal((await fetch(`${server.url}/anything`)).status, 404);
  });

  it('malformed payloads get invalidPayload and the server keeps working', async () => {
    const p = await player();
    for (const bad of [
      null,
      'text',
      42,
      [],
      { name: '' },
      { name: 'x'.repeat(50), avatar: 0 },
      { name: 'A' },
    ]) {
      assert.deepEqual(await emitRaw(p.client, 'room:create', bad), {
        ok: false,
        code: 'invalidPayload',
      });
    }
    assert.equal((await request(p.client, 'room:create', { name: 'Fine', avatar: 0 })).ok, true);
  });

  it('game actions with unknown types or extra fields are rejected or stripped', async () => {
    const { players } = await seatPlayers(server.url, 5);
    open.push(...players);
    unwrap(await request(players[0]!.client, 'game:start', {}));
    const view = await players[0]!.waitFor((v) => v.game !== null);
    assert.deepEqual(await emitRaw(players[0]!.client, 'game:action', { type: 'win' }), {
      ok: false,
      code: 'invalidPayload',
    });

    // Spoofing actorId as the President does nothing: the server uses the sender's seat.
    const presidentId = view.game!.presidentId!;
    const impostor = players.find((p) => p.playerId !== presidentId)!;
    const someoneElse = players.find((p) => p.playerId !== presidentId && p !== impostor)!;
    const spoof = await emitRaw(impostor.client, 'game:action', {
      type: 'nominate',
      chancellorId: someoneElse.playerId,
      actorId: presidentId,
    });
    assert.deepEqual(spoof, { ok: false, code: 'notYourTurn' });
  });

  it('intents without an ack callback are ignored without crashing', async () => {
    const p = await player();
    emitNoAck(p.client, 'room:create', { name: 'NoAck', avatar: 0 });
    assert.equal((await request(p.client, 'room:create', { name: 'Ack', avatar: 0 })).ok, true);
  });

  it('acting without a seat gets notInRoom', async () => {
    const p = await player();
    assert.deepEqual(await request(p.client, 'game:action', { type: 'vote', vote: 'ja' }), {
      ok: false,
      code: 'notInRoom',
    });
  });

  it('wrong room codes get roomNotFound', async () => {
    const p = await player();
    assert.deepEqual(await request(p.client, 'room:join', { code: 'QQQQ', name: 'A', avatar: 0 }), {
      ok: false,
      code: 'roomNotFound',
    });
  });

  it('spamming joins is rate limited with production limits', async () => {
    const strict = await startServer({ rate: DEFAULT_LIMITS.rate });
    const p = await connectPlayer(strict.url);
    try {
      const results = await Promise.all(
        Array.from({ length: 10 }, () =>
          request(p.client, 'room:join', { code: 'QQQQ', name: 'A', avatar: 0 }),
        ),
      );
      const codes = results.map((r) => (r.ok ? 'ok' : r.code));
      assert.deepEqual(
        codes.slice(0, 4),
        Array(4).fill('roomNotFound'),
        'a burst of 4 joins is allowed',
      );
      assert.ok(
        codes.slice(4).every((c) => c === 'rateLimited'),
        codes.join(),
      );
    } finally {
      p.client.disconnect();
      await strict.handle.close();
    }
  });

  it('oversized messages drop only that connection', async () => {
    const abuser = await player();
    const bystander = await player();
    const closed = new Promise((resolve) => abuser.client.once('disconnect', resolve));
    emitNoAck(abuser.client, 'room:create', { name: 'x'.repeat(10_000), avatar: 0 });
    await closed;
    assert.equal(
      (await request(bystander.client, 'room:create', { name: 'Still', avatar: 0 })).ok,
      true,
    );
  });
});
