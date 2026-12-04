import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { TableView } from '@secret-hitler/core';
import {
  connectTable,
  disconnectAll,
  playToEnd,
  request,
  seatPlayers,
  startServer,
  unwrap,
  type TestServer,
} from '../helpers/sockets.ts';

/** Random play reaches Investigate (7 players, slot 2) in most games; retry a few seeds. */
const SEEDS = [11, 12, 13, 14, 15, 16];

function assertPublic(view: TableView, tokens: string[]): void {
  const json = JSON.stringify(view);
  for (const t of tokens) assert.ok(!json.includes(t), 'seat token leaked to the table');
  if (!view.game) return;
  const g = view.game;
  assert.equal(g.viewerId, null);
  assert.equal(g.hand, null, `hand leaked in ${g.phase}`);
  assert.equal(g.peek, null, 'peek leaked');
  assert.deepEqual(g.actions, []);
  assert.deepEqual(g.mySessions, []);
  if (g.phase === 'gameOver') return;
  for (const p of g.players) {
    assert.equal(p.role, null, `role leaked at version ${view.version}`);
    assert.equal(p.party, null, `party leaked at version ${view.version}`);
  }
}

describe('table mode over real sockets', () => {
  let server: TestServer;
  before(async () => (server = await startServer()));
  after(() => server.handle.close());

  it('a table socket never receives roles, the hand, or an investigation result', async () => {
    let investigated = false;
    let sawHandPhase = false;

    for (const seed of SEEDS) {
      const { code, players } = await seatPlayers(server.url, 7);
      const table = await connectTable(server.url, code);
      try {
        await table.waitFor((v) => v.seats.length === 7 && v.game === null);
        unwrap(await request(players[0]!.client, 'game:start', {}));
        await table.waitFor((v) => v.game !== null);

        const final = await playToEnd(players, seed, [table]);
        const lastTable = await table.waitFor((v) => v.version >= final.version);
        assert.equal(lastTable.game!.phase, 'gameOver');
        assert.ok(
          lastTable.game!.players.every((p) => p.role !== null),
          'every role is revealed at the end',
        );

        const tokens = players.map((p) => p.seatToken);
        for (const view of table.views) assertPublic(view, tokens);
        sawHandPhase ||= table.views.some((v) => v.game?.phase === 'legislativePresident');

        const investigation = final.game!.log.find((e) => e.type === 'investigated');
        if (investigation?.type === 'investigated') {
          const president = players.find((p) => p.playerId === investigation.presidentId)!;
          const secret = president.views.some(
            (v) =>
              v.game?.phase !== 'gameOver' &&
              v.game?.players.find((p) => p.id === investigation.targetId)?.party != null,
          );
          assert.ok(secret, 'the investigating President did see the party');
          investigated = true;
        }
        assert.ok(!(await request(table.client, 'game:end', {})).ok, 'table cannot send intents');
      } finally {
        disconnectAll([...players, table]);
      }
      if (investigated) break;
    }

    assert.ok(sawHandPhase, 'the table watched a legislative session');
    assert.ok(investigated, 'at least one game reached Investigate Loyalty');
  });

  it('watchers are told when the room closes', async () => {
    const { code, players } = await seatPlayers(server.url, 1);
    const table = await connectTable(server.url, code);
    try {
      unwrap(await request(players[0]!.client, 'room:leave', {}));
      await new Promise((r) => setTimeout(r, 100));
      assert.deepEqual(table.closed, ['expired']);
    } finally {
      disconnectAll([...players, table]);
    }
  });
});
