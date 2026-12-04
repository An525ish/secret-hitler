import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  eligibleChancellors,
  EngineError,
  type EngineErrorCode,
  type Policy,
} from '@secret-hitler/core';
import {
  act,
  elect,
  failElection,
  id,
  legislate,
  makeGame,
  presidentOf,
  voteAll,
} from '../../helpers/fixtures.ts';

const L: Policy = 'liberal';
const F: Policy = 'fascist';
const engineError = (code: EngineErrorCode) => (e: unknown) =>
  e instanceof EngineError && e.code === code;

describe('nomination', () => {
  it('President nominates any other living player at game start', () => {
    assert.deepEqual(eligibleChancellors(makeGame(), id(0)), [id(1), id(2), id(3), id(4)]);
  });

  it('only the President can nominate', () => {
    assert.throws(
      () => act(makeGame(), { type: 'nominate', actorId: id(1), chancellorId: id(2) }),
      engineError('notYourTurn'),
    );
  });

  it('cannot nominate self, unknown or dead players', () => {
    const state = makeGame();
    state.players[3]!.alive = false;
    for (const target of [id(0), 'ghost', id(3)]) {
      assert.throws(
        () => act(state, { type: 'nominate', actorId: id(0), chancellorId: target }),
        engineError('invalidTarget'),
      );
    }
  });

  it('moves to voting and logs the nomination', () => {
    const s = act(makeGame(), { type: 'nominate', actorId: id(0), chancellorId: id(2) });
    assert.deepEqual(s.turn, {
      phase: 'voting',
      presidentId: id(0),
      chancellorId: id(2),
      votes: {},
    });
    assert.deepEqual(s.log.at(-1), { type: 'nominated', presidentId: id(0), chancellorId: id(2) });
  });
});

describe('term limits', () => {
  it('6+ alive: last elected President and Chancellor are both ineligible', () => {
    let s = makeGame({ count: 7, deck: Array(17).fill(L) });
    s = legislate(s, id(3)); // p0 President, p3 Chancellor; next President p1
    assert.equal(presidentOf(s), id(1));
    const eligible = eligibleChancellors(s, id(1));
    assert.ok(!eligible.includes(id(0)));
    assert.ok(!eligible.includes(id(3)));
    assert.ok(eligible.includes(id(2)));
  });

  it('5 alive: only the last Chancellor is ineligible', () => {
    let s = makeGame({ count: 5, deck: Array(17).fill(L) });
    s = legislate(s, id(3));
    const eligible = eligibleChancellors(s, id(1));
    assert.ok(eligible.includes(id(0)), 'last President is eligible at 5 players');
    assert.ok(!eligible.includes(id(3)));
  });

  it('a failed election does not change term limits', () => {
    let s = makeGame({ count: 7, deck: Array(17).fill(L) });
    s = legislate(s, id(3));
    s = failElection(s, id(2));
    assert.deepEqual(s.lastElected, { presidentId: id(0), chancellorId: id(3) });
  });
});

describe('voting', () => {
  const nominated = () =>
    act(makeGame(), { type: 'nominate', actorId: id(0), chancellorId: id(1) });

  it('waits until every living player votes', () => {
    let s = nominated();
    for (let i = 0; i < 4; i++) s = act(s, { type: 'vote', actorId: id(i), vote: 'ja' });
    assert.equal(s.turn.phase, 'voting');
    s = act(s, { type: 'vote', actorId: id(4), vote: 'nein' });
    assert.equal(s.turn.phase, 'legislativePresident');
  });

  it('rejects a second vote from the same player', () => {
    const s = act(nominated(), { type: 'vote', actorId: id(2), vote: 'ja' });
    assert.throws(
      () => act(s, { type: 'vote', actorId: id(2), vote: 'nein' }),
      engineError('notYourTurn'),
    );
  });

  it('dead players cannot vote and are not waited on', () => {
    const base = makeGame();
    base.players[4]!.alive = false;
    let s = act(base, { type: 'nominate', actorId: id(0), chancellorId: id(1) });
    assert.throws(
      () => act(s, { type: 'vote', actorId: id(4), vote: 'ja' }),
      engineError('notYourTurn'),
    );
    s = voteAll(s);
    assert.equal(s.turn.phase, 'legislativePresident');
  });

  it('a tie fails (needs strictly more than half)', () => {
    const s = act(makeGame({ count: 6 }), {
      type: 'nominate',
      actorId: id(0),
      chancellorId: id(1),
    });
    const done = voteAll(s, [id(3), id(4), id(5)]);
    assert.equal(done.turn.phase, 'nominating');
    assert.equal(done.board.electionTracker, 1);
  });

  it('logs every vote once the election resolves', () => {
    const done = voteAll(nominated(), [id(4)]);
    const entry = done.log.find((e) => e.type === 'election');
    assert.deepEqual(entry, {
      type: 'election',
      presidentId: id(0),
      chancellorId: id(1),
      votes: { p0: 'ja', p1: 'ja', p2: 'ja', p3: 'ja', p4: 'nein' },
      passed: true,
    });
  });

  it('a passed vote draws 3 cards for the President and records the government', () => {
    const s = elect(makeGame({ deck: [F, L, F, L, L, ...Array(12).fill(F)] }), id(1));
    assert.deepEqual(s.turn, {
      phase: 'legislativePresident',
      presidentId: id(0),
      chancellorId: id(1),
      hand: [F, L, F],
    });
    assert.equal(s.board.drawPile.length, 14);
    assert.deepEqual(s.lastElected, { presidentId: id(0), chancellorId: id(1) });
  });
});

describe('presidency rotation', () => {
  it('passes clockwise after a failed election and wraps around', () => {
    let s = makeGame({ presidentIndex: 3 });
    s = failElection(s, id(1));
    assert.equal(presidentOf(s), id(4));
    s = failElection(s, id(1));
    assert.equal(presidentOf(s), id(0));
  });

  it('skips dead players', () => {
    const base = makeGame();
    base.players[1]!.alive = false;
    const s = failElection(base, id(2));
    assert.equal(presidentOf(s), id(2));
  });
});

describe('Hitler elected Chancellor', () => {
  it('with 3+ Fascist policies: Fascists win immediately', () => {
    const s = elect(makeGame({ board: { fascist: 3 } }), id(4));
    assert.deepEqual(s.turn, { phase: 'gameOver', winner: 'fascist', reason: 'hitlerElected' });
  });

  it('with fewer than 3 Fascist policies: game continues', () => {
    const s = elect(makeGame({ board: { fascist: 2 } }), id(4));
    assert.equal(s.turn.phase, 'legislativePresident');
  });

  it('a non-Hitler Fascist Chancellor in the zone does not win', () => {
    const s = elect(makeGame({ board: { fascist: 3 } }), id(3));
    assert.equal(s.turn.phase, 'legislativePresident');
  });
});

describe('election tracker and chaos', () => {
  it('increments on each failed election', () => {
    let s = failElection(makeGame(), id(1));
    assert.equal(s.board.electionTracker, 1);
    s = failElection(s, id(2));
    assert.equal(s.board.electionTracker, 2);
  });

  it('third failure enacts the top policy, resets tracker, clears term limits, grants no power', () => {
    let s = makeGame({ count: 7, deck: [L, L, L, F, ...Array(13).fill(F)] });
    s = legislate(s, id(3)); // enacts L, sets term limits
    s = failElection(s, id(2));
    s = failElection(s, id(4));
    assert.equal(s.board.electionTracker, 2);
    const fascistBefore = s.board.fascist;
    s = failElection(s, id(5));
    assert.equal(s.board.fascist, fascistBefore + 1);
    assert.equal(s.board.electionTracker, 0);
    assert.equal(s.lastElected, null);
    assert.equal(s.turn.phase, 'nominating', 'no executive power from chaos');
    assert.deepEqual(
      s.log.findLast((e) => e.type === 'policyEnacted'),
      {
        type: 'policyEnacted',
        policy: F,
        chaos: true,
      },
    );
  });

  it('chaos can win the game', () => {
    let s = makeGame({ deck: Array(17).fill(L), board: { liberal: 4, electionTracker: 2 } });
    s = failElection(s, id(1));
    assert.deepEqual(s.turn, { phase: 'gameOver', winner: 'liberal', reason: 'liberalPolicies' });
  });

  it('chaos power slot is skipped even when it would grant one', () => {
    let s = makeGame({
      count: 5,
      deck: Array(17).fill(F),
      board: { fascist: 2, electionTracker: 2 },
    });
    s = failElection(s, id(1));
    assert.equal(s.board.fascist, 3);
    assert.equal(s.turn.phase, 'nominating');
  });

  it('enactment by a government resets the tracker', () => {
    let s = makeGame({ deck: Array(17).fill(L), board: { electionTracker: 2 } });
    s = legislate(s, id(1));
    assert.equal(s.board.electionTracker, 0);
  });
});
