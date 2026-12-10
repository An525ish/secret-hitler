import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { io } from 'socket.io-client';
import { DEFAULT_LIMITS } from '../../src/server.ts';
import {
  connectPlayer,
  disconnectAll,
  request,
  seatPlayers,
  startServer,
  unwrap,
  type Player,
  type TestServer,
} from '../helpers/sockets.ts';

/** Resolves true on connect, false when the server refuses the handshake. */
function connectsWith(url: string, origin: string): Promise<boolean> {
  const client = io(url, {
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
    extraHeaders: { origin },
  });
  return new Promise((resolve) => {
    client.once('connect', () => {
      client.close();
      resolve(true);
    });
    client.once('connect_error', () => {
      client.close();
      resolve(false);
    });
  });
}

describe('hardening', () => {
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

  it('refuses WebSockets from origins outside WEB_ORIGIN', async () => {
    assert.equal(await connectsWith(server.url, 'https://evil.example'), false);
    assert.equal(await connectsWith(server.url, 'http://localhost:3000'), true);
  });

  it('a socket that creates a second room lets go of the first at once', async () => {
    const p = await player();
    const first = unwrap(await request(p.client, 'room:create', { name: 'Hop', avatar: 0 }));
    const second = unwrap(await request(p.client, 'room:create', { name: 'Hop', avatar: 0 }));
    assert.equal(server.handle.ctx.store.get(first.code), undefined);
    assert.ok(server.handle.ctx.store.get(second.code));
  });

  it('a failed join keeps the seat you already hold', async () => {
    const p = await player();
    const created = unwrap(await request(p.client, 'room:create', { name: 'Stay', avatar: 0 }));
    const missing = await request(p.client, 'room:join', { code: 'QQQQ', name: 'Stay', avatar: 0 });
    assert.deepEqual(missing, { ok: false, code: 'roomNotFound' });
    const seat = server.handle.ctx.store.get(created.code)?.seats[0];
    assert.ok(seat?.connectionId, 'still seated and connected');
  });

  it('rejoining the room you are in keeps your seat without an away flicker', async () => {
    const host = await player();
    const guest = await player();
    const room = unwrap(await request(host.client, 'room:create', { name: 'Host', avatar: 0 }));
    const join = { code: room.code, name: 'Guest', avatar: 1 };
    const seated = unwrap(await request(guest.client, 'room:join', join));
    await host.waitFor((v) => v.seats.length === 2);
    const before = host.views.length;

    const again = unwrap(
      await request(guest.client, 'room:join', { ...join, seatToken: seated.seatToken }),
    );
    await host.waitFor((v) => v.version > host.views[before - 1]!.version);

    assert.equal(again.playerId, seated.playerId);
    assert.equal(host.views.length, before + 1, 'one broadcast, not away then back');
    assert.ok(host.latest().seats.every((s) => s.connected));
  });

  it('reports load for the periodic stats line', async () => {
    const p = await player();
    unwrap(await request(p.client, 'room:create', { name: 'Stats', avatar: 0 }));
    const stats = server.handle.stats();
    assert.equal(stats.rooms, server.handle.ctx.store.size);
    assert.ok(stats.connections >= 1);
    assert.ok(stats.ipBuckets >= 1);
    assert.ok(stats.heapMb > 0);
  });
});

describe('per-IP rate limit', () => {
  it('caps joins across many sockets from one address', async () => {
    const strict = await startServer({
      rate: DEFAULT_LIMITS.rate,
      ipRate: { capacity: 100, refillPerSec: 1 },
    });
    const sockets = await Promise.all(Array.from({ length: 12 }, () => connectPlayer(strict.url)));
    try {
      const results = await Promise.all(
        sockets.flatMap((s) =>
          Array.from({ length: 4 }, () =>
            request(s.client, 'room:join', { code: 'QQQQ', name: 'A', avatar: 0 }),
          ),
        ),
      );
      const limited = results.filter((r) => !r.ok && r.code === 'rateLimited').length;
      // 4 joins fit each socket's own burst, so only the IP bucket (20 joins) can refuse the rest.
      assert.ok(limited >= 20, `expected the IP bucket to refuse joins, got ${limited}`);
    } finally {
      disconnectAll(sockets);
      await strict.handle.close();
    }
  });
});

describe('shutdown', () => {
  it('tells every connected seat the server is restarting', async () => {
    const restarting = await startServer();
    const { players } = await seatPlayers(restarting.url, 2);
    const told = Promise.all(
      players.map(
        (p) =>
          new Promise<void>((resolve) => {
            p.client.once('room:closed', () => resolve());
            p.client.once('disconnect', () => setTimeout(resolve, 100));
          }),
      ),
    );
    await restarting.handle.close();
    await told;
    assert.deepEqual(
      players.map((p) => p.closed),
      [['serverRestart'], ['serverRestart']],
    );
    disconnectAll(players);
  });
});
