import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AdminHistory, AdminOverview, AdminRooms } from '@secret-hitler/core';
import { disconnectAll, seatPlayers, startServer, type TestServer } from '../helpers/sockets.ts';

const TOKEN = 'test-admin-token-0123456789abcdef';
const WEB = 'http://localhost:3000';

const call = (server: TestServer, path: string, init: RequestInit & { token?: string } = {}) => {
  const { token = TOKEN, headers, ...rest } = init;
  return fetch(`${server.url}${path}`, {
    ...rest,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
  });
};

async function withServer(
  env: Parameters<typeof startServer>[1],
  run: (server: TestServer) => Promise<void>,
  limits: Parameters<typeof startServer>[0] = {},
) {
  const server = await startServer(limits, env);
  try {
    await run(server);
  } finally {
    await server.handle.close();
  }
}

test('without ADMIN_TOKEN the admin routes do not exist', async () => {
  await withServer({}, async (server) => {
    for (const path of ['/admin/overview', '/admin/rooms', '/admin/history?range=24h']) {
      assert.equal((await call(server, path)).status, 404, path);
    }
    assert.equal((await call(server, '/admin/rooms/ABCD/close', { method: 'POST' })).status, 404);
  });
});

test('a missing or wrong token is turned away, and nothing is cached', async () => {
  await withServer({ ADMIN_TOKEN: TOKEN }, async (server) => {
    assert.equal((await call(server, '/admin/overview', { token: '' })).status, 401);
    assert.equal((await call(server, '/admin/overview', { token: `${TOKEN}x` })).status, 401);
    const ok = await call(server, '/admin/overview');
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('cache-control'), 'no-store');
  });
});

test('wrong guesses run out fast: the per-IP limit answers 429', async () => {
  await withServer(
    { ADMIN_TOKEN: TOKEN },
    async (server) => {
      const statuses = [];
      for (let i = 0; i < 4; i++) {
        statuses.push((await call(server, '/admin/overview', { token: 'wrong' })).status);
      }
      assert.deepEqual(statuses, [401, 401, 429, 429]);
    },
    { adminRate: { capacity: 20, refillPerSec: 0.001 } },
  );
});

test('only the web origin may call it from a browser', async () => {
  await withServer({ ADMIN_TOKEN: TOKEN }, async (server) => {
    const preflight = await call(server, '/admin/rooms', {
      method: 'OPTIONS',
      token: '',
      headers: { origin: WEB, 'access-control-request-headers': 'authorization' },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), WEB);
    assert.match(preflight.headers.get('access-control-allow-headers') ?? '', /authorization/i);

    const ok = await call(server, '/admin/rooms', { headers: { origin: WEB } });
    assert.equal(ok.headers.get('access-control-allow-origin'), WEB);

    const other = await call(server, '/admin/rooms', {
      headers: { origin: 'https://evil.example' },
    });
    assert.equal(other.status, 403);
  });
});

test('a seated room shows in the counts and the list, without seat tokens', async () => {
  await withServer({ ADMIN_TOKEN: TOKEN }, async (server) => {
    const { code, players } = await seatPlayers(server.url, 3);
    try {
      const overview = (await (await call(server, '/admin/overview')).json()) as AdminOverview;
      assert.deepEqual(overview.live, { sockets: 3, rooms: 1, games: 0, seated: 3, connected: 3 });
      assert.equal(overview.last24h.roomsCreated, 1);

      const res = await call(server, '/admin/rooms');
      const text = await res.text();
      const { rooms } = JSON.parse(text) as AdminRooms;
      assert.equal(rooms[0]?.code, code);
      assert.deepEqual(
        rooms[0]?.players.map((p) => p.name),
        ['Player 0', 'Player 1', 'Player 2'],
      );
      for (const p of players) assert.ok(!text.includes(p.seatToken), 'no seat token');
    } finally {
      disconnectAll(players);
    }
  });
});

test('closing a room tells every phone in it, and the code is gone after', async () => {
  await withServer({ ADMIN_TOKEN: TOKEN }, async (server) => {
    const { code, players } = await seatPlayers(server.url, 2);
    try {
      const closed = await call(server, `/admin/rooms/${code}/close`, { method: 'POST' });
      assert.equal(closed.status, 204);
      await new Promise((r) => setTimeout(r, 100));
      for (const p of players) assert.deepEqual(p.closed, ['closedByAdmin']);

      const { rooms } = (await (await call(server, '/admin/rooms')).json()) as AdminRooms;
      assert.deepEqual(rooms, []);
      assert.equal(
        (await call(server, `/admin/rooms/${code}/close`, { method: 'POST' })).status,
        404,
      );
      assert.equal((await call(server, '/admin/rooms/nope/close', { method: 'POST' })).status, 404);
      assert.equal(
        (await call(server, `/admin/rooms/${code}/close`)).status,
        404,
        'GET does not close',
      );
    } finally {
      disconnectAll(players);
    }
  });
});

test('history takes 24h or 7d, nothing else', async () => {
  await withServer({ ADMIN_TOKEN: TOKEN }, async (server) => {
    const day = (await (await call(server, '/admin/history?range=24h')).json()) as AdminHistory;
    assert.equal(day.range, '24h');
    assert.deepEqual(Object.keys(day.outcomes).sort(), [
      'fascistPolicies',
      'hitlerElected',
      'hitlerExecuted',
      'liberalPolicies',
    ]);
    assert.equal((await call(server, '/admin/history?range=1y')).status, 400);
    assert.equal((await call(server, '/admin/history')).status, 400);
  });
});

test('history survives a restart through STATS_FILE', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'sh-admin-')), 'stats.json');
  await withServer({ ADMIN_TOKEN: TOKEN, STATS_FILE: file }, async (server) => {
    const { players } = await seatPlayers(server.url, 1);
    disconnectAll(players);
  });
  await withServer({ ADMIN_TOKEN: TOKEN, STATS_FILE: file }, async (server) => {
    const day = (await (await call(server, '/admin/history?range=24h')).json()) as AdminHistory;
    assert.equal(
      day.points.reduce((sum, p) => sum + p.roomsCreated, 0),
      1,
    );
  });
});
