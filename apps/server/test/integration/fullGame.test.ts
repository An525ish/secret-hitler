import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import {
  HITLER_KNOWS_FASCISTS_MAX,
  createSeededRng,
  type Role,
  type RoomView,
} from '@secret-hitler/core';
import {
  disconnectAll,
  request,
  seatPlayers,
  startServer,
  unwrap,
  type Player,
  type TestServer,
} from '../helpers/sockets.ts';

const MAX_STEPS = 600;

function mayKnow(
  viewerRole: Role,
  targetRole: Role,
  isSelf: boolean,
  playerCount: number,
): boolean {
  if (isSelf) return true;
  if (targetRole === 'liberal') return false;
  if (viewerRole === 'fascist') return true;
  return viewerRole === 'hitler' && playerCount <= HITLER_KNOWS_FASCISTS_MAX;
}

/** Plays random legal moves until the game ends, waiting for every client to catch up each step. */
async function playToEnd(players: Player[], seed: number): Promise<RoomView> {
  const rng = createSeededRng(seed);
  for (let step = 0; step < MAX_STEPS; step++) {
    const game = players[0]!.latest().game!;
    if (game.phase === 'gameOver') return players[0]!.latest();

    const movers = players.filter((p) => p.latest().game!.actions.some((a) => a.type !== 'claim'));
    assert.ok(movers.length > 0, `step ${step}: nobody can move in ${game.phase}`);
    const mover = movers[rng.int(movers.length)]!;
    const options = mover.latest().game!.actions.filter((a) => a.type !== 'claim');
    const { actorId: _actor, ...payload } = options[rng.int(options.length)]!;

    unwrap(await request(mover.client, 'game:action', payload));
    const version = mover.latest().version;
    await Promise.all(players.map((p) => p.waitFor((v) => v.version >= version)));
  }
  throw new Error('Game did not finish');
}

describe('full game over real sockets', () => {
  let server: TestServer;
  before(async () => (server = await startServer()));
  after(() => server.handle.close());

  for (const [count, seed] of [
    [5, 1],
    [7, 2],
    [10, 3],
  ] as const) {
    it(`${count} players play to the end without leaking anything`, async () => {
      const { players } = await seatPlayers(server.url, count);
      try {
        unwrap(await request(players[0]!.client, 'game:start', {}));
        await Promise.all(players.map((p) => p.waitFor((v) => v.game !== null)));

        const final = await playToEnd(players, seed);
        assert.equal(final.game!.phase, 'gameOver');
        assert.ok(final.game!.winner);

        const roles = new Map(final.game!.players.map((p) => [p.id, p.role!]));
        const tokens = players.map((p) => p.seatToken);

        for (const p of players) {
          const myRole = roles.get(p.playerId)!;
          let lastVersion = 0;
          for (const view of p.views) {
            assert.ok(view.version > lastVersion, 'versions strictly increase per client');
            lastVersion = view.version;
            assert.equal(view.youId, p.playerId);

            const json = JSON.stringify(view);
            for (const t of tokens) assert.ok(!json.includes(t), 'seat token leaked');

            if (!view.game || view.game.phase === 'gameOver') continue;
            for (const seen of view.game.players) {
              if (seen.role === null) continue;
              const allowed = mayKnow(myRole, roles.get(seen.id)!, seen.id === p.playerId, count);
              assert.ok(allowed, `${myRole} saw ${seen.role} at version ${view.version}`);
            }
          }
        }
      } finally {
        disconnectAll(players);
      }
    });
  }

  it('host can start a new game after one ends', async () => {
    const { players } = await seatPlayers(server.url, 5);
    try {
      unwrap(await request(players[0]!.client, 'game:start', {}));
      await Promise.all(players.map((p) => p.waitFor((v) => v.game !== null)));
      await playToEnd(players, 9);
      unwrap(await request(players[0]!.client, 'game:start', {}));
      const fresh = await players[0]!.waitFor((v) => v.game?.phase === 'nominating');
      assert.equal(fresh.game!.log.length, 1);
    } finally {
      disconnectAll(players);
    }
  });
});
