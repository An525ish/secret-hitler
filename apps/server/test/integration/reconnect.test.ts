import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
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

describe('reconnecting', () => {
  let server: TestServer;
  before(async () => (server = await startServer({ graceMs: 200 })));
  after(() => server.handle.close());
  /** Clients opened mid-test, cleaned up with the seated players. */
  const extra: Player[] = [];

  it('mid-game: others see the player away, then back in the same seat with their private view', async () => {
    const { code, players } = await seatPlayers(server.url, 5);
    const [host, , dropper] = players;
    try {
      unwrap(await request(host!.client, 'game:start', {}));
      const before = await dropper!.waitFor((v) => v.game !== null);
      const myRole = before.game!.players.find((p) => p.id === dropper!.playerId)!.role;

      dropper!.client.disconnect();
      await host!.waitFor(
        (v) => v.seats.find((s) => s.id === dropper!.playerId)?.connected === false,
      );

      const back = await connectPlayer(server.url);
      extra.push(back);
      const rejoined = unwrap(
        await request(back.client, 'room:join', {
          code,
          name: 'Someone Else',
          avatar: 5,
          seatToken: dropper!.seatToken,
        }),
      );
      assert.equal(rejoined.playerId, dropper!.playerId);

      const view = await back.waitFor((v) => v.game !== null);
      assert.equal(view.youId, dropper!.playerId);
      assert.equal(view.game!.players.find((p) => p.id === view.youId)!.role, myRole);
      assert.equal(view.seats.length, 5);
      await host!.waitFor((v) => v.seats.every((s) => s.connected));
    } finally {
      disconnectAll([...players, ...extra]);
    }
  });

  it('opening a second tab takes over the seat and closes the first', async () => {
    const { code, players } = await seatPlayers(server.url, 2);
    const original = players[1]!;
    try {
      const tab = await connectPlayer(server.url);
      extra.push(tab);
      unwrap(
        await request(tab.client, 'room:join', {
          code,
          name: 'Player 1',
          avatar: 1,
          seatToken: original.seatToken,
        }),
      );
      await tab.waitFor((v) => v.youId === original.playerId);
      assert.deepEqual(original.closed, ['openedElsewhere']);

      const stale = await request(original.client, 'room:leave', {});
      assert.deepEqual(
        stale,
        { ok: false, code: 'notInRoom' },
        'old tab no longer controls the seat',
      );
    } finally {
      disconnectAll([...players, ...extra]);
    }
  });

  it('a join whose ack never arrived is reclaimed by retrying with the same token', async () => {
    const { code, players } = await seatPlayers(server.url, 2);
    const seatToken = 'b'.repeat(32);
    try {
      const lost = await connectPlayer(server.url);
      unwrap(await request(lost.client, 'room:join', { code, name: 'Sam', avatar: 3, seatToken }));
      lost.client.disconnect();
      await players[0]!.waitFor((v) => v.seats.some((s) => s.name === 'Sam' && !s.connected));

      const retry = await connectPlayer(server.url);
      extra.push(retry);
      unwrap(await request(retry.client, 'room:join', { code, name: 'Sam', avatar: 3, seatToken }));
      const view = await players[0]!.waitFor((v) => v.seats.every((s) => s.connected));
      assert.equal(view.seats.filter((s) => s.name === 'Sam').length, 1);
    } finally {
      disconnectAll([...players, ...extra]);
    }
  });

  it('lobby: seat is freed after the grace period', async () => {
    const { players } = await seatPlayers(server.url, 3);
    try {
      players[2]!.client.disconnect();
      const view = await players[0]!.waitFor((v) => v.seats.length === 2);
      assert.ok(!view.seats.some((s) => s.id === players[2]!.playerId));
    } finally {
      disconnectAll([...players, ...extra]);
    }
  });

  it('kicked player is told and can no longer act', async () => {
    const { players } = await seatPlayers(server.url, 3);
    try {
      unwrap(await request(players[0]!.client, 'lobby:kick', { playerId: players[1]!.playerId }));
      await players[0]!.waitFor((v) => v.seats.length === 2);
      assert.deepEqual(players[1]!.closed, ['kicked']);
      assert.deepEqual(await request(players[1]!.client, 'game:start', {}), {
        ok: false,
        code: 'notInRoom',
      });
    } finally {
      disconnectAll([...players, ...extra]);
    }
  });
});
