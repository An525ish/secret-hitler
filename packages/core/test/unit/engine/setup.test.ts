import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSeededRng, createGame, EngineError } from '@secret-hitler/core';

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const count = <T>(xs: T[], x: T) => xs.filter((v) => v === x).length;

describe('setup: players and roles', () => {
  const expected: Record<number, [number, number]> = {
    5: [3, 1],
    6: [4, 1],
    7: [4, 2],
    8: [5, 2],
    9: [5, 3],
    10: [6, 3],
  };

  for (const [n, [liberals, fascists]] of Object.entries(expected)) {
    it(`${n} players: ${liberals} liberals, ${fascists} fascists, 1 Hitler`, () => {
      const roles = createGame(seats(Number(n)), createSeededRng(7)).players.map((p) => p.role);
      assert.equal(count(roles, 'liberal'), liberals);
      assert.equal(count(roles, 'fascist'), fascists);
      assert.equal(count(roles, 'hitler'), 1);
    });
  }

  for (const n of [0, 4, 11]) {
    it(`rejects ${n} players`, () => {
      assert.throws(
        () => createGame(seats(n), createSeededRng(1)),
        (e: unknown) => e instanceof EngineError && e.code === 'invalidPlayers',
      );
    });
  }

  it('rejects duplicate ids', () => {
    const dup = [...seats(4), { id: 'p0', name: 'Again' }];
    assert.throws(() => createGame(dup, createSeededRng(1)), EngineError);
  });

  it('keeps seat order and names, everyone alive', () => {
    const state = createGame(seats(6), createSeededRng(3));
    assert.deepEqual(
      state.players.map((p) => [p.id, p.name, p.alive]),
      seats(6).map((s) => [s.id, s.name, true]),
    );
  });
});

describe('setup: deck and first turn', () => {
  it('builds a 17-card deck with 6 liberal and 11 fascist policies', () => {
    const { board } = createGame(seats(5), createSeededRng(1));
    assert.equal(board.drawPile.length, 17);
    assert.equal(count(board.drawPile, 'liberal'), 6);
    assert.equal(count(board.drawPile, 'fascist'), 11);
    assert.deepEqual([board.liberal, board.fascist, board.electionTracker], [0, 0, 0]);
    assert.deepEqual(board.discardPile, []);
  });

  it('starts in nominating with a random first President matching rotation', () => {
    const presidents = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      const state = createGame(seats(5), createSeededRng(seed));
      assert.equal(state.turn.phase, 'nominating');
      const presidentId = 'presidentId' in state.turn ? state.turn.presidentId : '';
      assert.equal(state.players[state.rotationIndex]!.id, presidentId);
      assert.deepEqual(state.log, [{ type: 'gameStarted', presidentId }]);
      presidents.add(presidentId);
    }
    assert.ok(presidents.size > 1, 'first President should vary');
  });

  it('is deterministic for a given seed and differs across seeds', () => {
    const a = createGame(seats(7), createSeededRng(9));
    const b = createGame(seats(7), createSeededRng(9));
    const c = createGame(seats(7), createSeededRng(10));
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
  });
});
