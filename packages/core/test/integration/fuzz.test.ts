import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  apply,
  HITLER_KNOWS_FASCISTS_MAX,
  legalActions,
  project,
  createSeededRng,
  type Rng,
  createGame,
  type GameState,
  type Player,
  type Power,
  type WinReason,
} from '@secret-hitler/core';

/** `npm run test:fuzz` runs 20k games before a release; the default keeps `npm test` fast. */
const GAMES = Number(process.env.FUZZ_GAMES ?? 2_000);
/** Projection + immutability checks are heavier; run them on a tenth of the games. */
const DEEP_CHECK_GAMES = Math.ceil(GAMES / 10);
const MAX_STEPS = 500;

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));

function cardCount(s: GameState): number {
  const hand = 'hand' in s.turn ? s.turn.hand.length : 0;
  return (
    s.board.drawPile.length + s.board.discardPile.length + s.board.liberal + s.board.fascist + hand
  );
}

function checkInvariants(s: GameState, ctx: string): void {
  const hitler = s.players.find((p) => p.role === 'hitler')!;
  assert.equal(cardCount(s), 17, `${ctx}: 17 cards`);
  assert.ok(s.board.electionTracker >= 0 && s.board.electionTracker < 3, `${ctx}: tracker`);
  assert.ok(s.board.liberal <= 5 && s.board.fascist <= 6, `${ctx}: track bounds`);
  assert.equal(s.players.filter((p) => p.role === 'hitler').length, 1);

  const turn = s.turn;
  if (turn.phase === 'gameOver') {
    const { winner, reason } = turn;
    const expected: Record<WinReason, boolean> = {
      liberalPolicies: winner === 'liberal' && s.board.liberal === 5,
      hitlerExecuted: winner === 'liberal' && !hitler.alive,
      fascistPolicies: winner === 'fascist' && s.board.fascist === 6,
      hitlerElected:
        winner === 'fascist' && s.board.fascist >= 3 && s.lastElected?.chancellorId === hitler.id,
    };
    assert.ok(expected[reason], `${ctx}: win ${reason} is consistent`);
    return;
  }

  assert.ok(hitler.alive, `${ctx}: Hitler alive while game runs`);
  assert.ok(s.board.liberal < 5 && s.board.fascist < 6, `${ctx}: no missed policy win`);
  const president = s.players.find((p) => p.id === turn.presidentId);
  assert.ok(president?.alive, `${ctx}: President is alive`);
}

function mayKnowRole(s: GameState, viewer: Player, target: Player): boolean {
  if (s.turn.phase === 'gameOver' || viewer.id === target.id) return true;
  if (target.role === 'liberal') return false;
  if (viewer.role === 'fascist') return true;
  return viewer.role === 'hitler' && s.players.length <= HITLER_KNOWS_FASCISTS_MAX;
}

function checkProjections(s: GameState, ctx: string): void {
  const outsider = project(s, 'outsider');
  if (s.turn.phase !== 'gameOver') {
    assert.ok(
      outsider.players.every((p) => p.role === null && p.party === null),
      `${ctx}: outsider leak`,
    );
  }
  assert.equal(outsider.hand, null);
  assert.equal(outsider.peek, null);

  for (const viewer of s.players) {
    const view = project(s, viewer.id);
    view.players.forEach((seen, i) => {
      const target = s.players[i]!;
      if (seen.role !== null) {
        assert.ok(mayKnowRole(s, viewer, target), `${ctx}: ${viewer.id} sees ${target.id} role`);
        assert.equal(seen.role, target.role);
      }
      if (seen.party !== null && seen.role === null) {
        const investigated = s.investigations.some(
          (inv) => inv.presidentId === viewer.id && inv.targetId === target.id,
        );
        assert.ok(
          investigated,
          `${ctx}: ${viewer.id} sees ${target.id} party without investigating`,
        );
      }
    });
    if (view.hand) {
      const turn = s.turn;
      const holder =
        turn.phase === 'legislativePresident'
          ? turn.presidentId
          : 'chancellorId' in turn
            ? turn.chancellorId
            : null;
      assert.equal(viewer.id, holder, `${ctx}: ${viewer.id} sees a hand they do not hold`);
    }
    assert.deepEqual(view.actions, legalActions(s, viewer.id));
  }
}

interface Coverage {
  reasons: Set<WinReason>;
  powers: Set<Power>;
  vetoes: number;
  reshuffles: number;
  chaos: number;
}

function playRandomGame(seed: number, deep: boolean, coverage: Coverage): void {
  const rng: Rng = createSeededRng(seed);
  const count = 5 + (seed % 6);
  let state = createGame(seats(count), rng);
  checkInvariants(state, `seed ${seed} start`);

  for (let step = 0; step < MAX_STEPS && state.turn.phase !== 'gameOver'; step++) {
    const ctx = `seed ${seed} step ${step} (${state.turn.phase})`;
    const legal = state.players.flatMap((p) => legalActions(state, p.id));
    const progress = legal.filter((a) => a.type !== 'claim');
    assert.ok(progress.length > 0, `${ctx}: deadlock, nobody can move`);

    // Claims are optional; take them sometimes so they get exercised without stalling.
    const pool = rng.int(4) === 0 ? legal : progress;
    const action = pool[rng.int(pool.length)]!;

    const before = deep ? structuredClone(state) : null;
    const next = apply(state, action, rng);
    if (before) assert.deepEqual(state, before, `${ctx}: apply mutated its input`);
    state = next;

    if (state.turn.phase === 'executive') coverage.powers.add(state.turn.power);
    checkInvariants(state, ctx);
    if (deep) checkProjections(state, ctx);
  }

  assert.equal(state.turn.phase, 'gameOver', `seed ${seed}: game should end`);
  if (state.turn.phase === 'gameOver') coverage.reasons.add(state.turn.reason);
  coverage.vetoes += state.log.filter((e) => e.type === 'vetoResolved' && e.accepted).length;
  coverage.reshuffles += state.log.filter((e) => e.type === 'deckReshuffled').length;
  coverage.chaos += state.log.filter((e) => e.type === 'policyEnacted' && e.chaos).length;
}

describe('fuzz: random legal games', () => {
  it(`${GAMES} games keep every invariant and never leak`, () => {
    const coverage: Coverage = {
      reasons: new Set(),
      powers: new Set(),
      vetoes: 0,
      reshuffles: 0,
      chaos: 0,
    };
    for (let seed = 0; seed < GAMES; seed++)
      playRandomGame(seed, seed < DEEP_CHECK_GAMES, coverage);

    assert.deepEqual(
      [...coverage.reasons].sort(),
      ['fascistPolicies', 'hitlerElected', 'hitlerExecuted', 'liberalPolicies'],
      'every win condition is reached',
    );
    assert.deepEqual(
      [...coverage.powers].sort(),
      ['execution', 'investigate', 'peek', 'specialElection'],
      'every power is exercised',
    );
    assert.ok(coverage.vetoes > 0, 'veto exercised');
    assert.ok(coverage.reshuffles > 0, 'reshuffle exercised');
    assert.ok(coverage.chaos > 0, 'chaos exercised');
  });
});
