import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  legalActions,
  EngineError,
  type EngineErrorCode,
  type GameState,
  type Policy,
} from '@secret-hitler/core';
import { act, elect, failElection, id, legislate, makeGame } from '../../helpers/fixtures.ts';

const L: Policy = 'liberal';
const F: Policy = 'fascist';
const engineError = (code: EngineErrorCode) => (e: unknown) =>
  e instanceof EngineError && e.code === code;
const allCards = (s: GameState) =>
  s.board.drawPile.length +
  s.board.discardPile.length +
  s.board.liberal +
  s.board.fascist +
  ('hand' in s.turn ? s.turn.hand.length : 0);

describe('legislative session: President', () => {
  const session = () => elect(makeGame({ deck: [F, L, F, ...Array(14).fill(F)] }), id(1));

  it('discards one card face down and passes the other two', () => {
    const s = act(session(), { type: 'discard', actorId: id(0), index: 1 });
    assert.deepEqual(s.turn, {
      phase: 'legislativeChancellor',
      presidentId: id(0),
      chancellorId: id(1),
      hand: [F, F],
      vetoRejected: false,
    });
    assert.deepEqual(s.board.discardPile, [L]);
    assert.deepEqual(s.sessions.at(-1)!.chancellorHand, [F, F]);
  });

  it('only the President can discard, and only indexes 0..2', () => {
    assert.throws(
      () => act(session(), { type: 'discard', actorId: id(1), index: 0 }),
      engineError('notYourTurn'),
    );
    assert.throws(
      () => act(session(), { type: 'discard', actorId: id(0), index: 3 }),
      engineError('invalidTarget'),
    );
    assert.throws(
      () => act(session(), { type: 'discard', actorId: id(0), index: -1 }),
      engineError('invalidTarget'),
    );
  });

  it('does not mutate the input state', () => {
    const before = session();
    const snapshot = structuredClone(before);
    act(before, { type: 'discard', actorId: id(0), index: 0 });
    assert.deepEqual(before, snapshot);
  });
});

describe('legislative session: Chancellor', () => {
  const chancellorTurn = (deck: Policy[], board = {}) => {
    const s = elect(makeGame({ deck, board }), id(1));
    return act(s, { type: 'discard', actorId: id(0), index: 0 });
  };

  it('discards one and enacts the other', () => {
    const s = act(chancellorTurn([F, L, F, ...Array(14).fill(F)]), {
      type: 'discard',
      actorId: id(1),
      index: 1,
    });
    assert.equal(s.board.liberal, 1);
    assert.deepEqual(s.board.discardPile, [F, F]);
    assert.deepEqual(
      s.log.findLast((e) => e.type === 'policyEnacted'),
      {
        type: 'policyEnacted',
        policy: L,
        chaos: false,
      },
    );
    assert.equal(s.sessions.at(-1)!.enacted, L);
  });

  it('only the Chancellor can discard, and only indexes 0..1', () => {
    const s = chancellorTurn(Array(17).fill(L));
    assert.throws(
      () => act(s, { type: 'discard', actorId: id(0), index: 0 }),
      engineError('notYourTurn'),
    );
    assert.throws(
      () => act(s, { type: 'discard', actorId: id(1), index: 2 }),
      engineError('invalidTarget'),
    );
  });

  it('records the private session for both officers', () => {
    const s = legislate(makeGame({ deck: [F, L, L, ...Array(14).fill(F)] }), id(1));
    assert.deepEqual(s.sessions, [
      {
        presidentId: id(0),
        chancellorId: id(1),
        presidentHand: [F, L, L],
        chancellorHand: [L, L],
        enacted: L,
        claims: {},
      },
    ]);
  });

  it('5 Liberal policies win for Liberals', () => {
    const s = legislate(makeGame({ deck: Array(17).fill(L), board: { liberal: 4 } }), id(1));
    assert.deepEqual(s.turn, { phase: 'gameOver', winner: 'liberal', reason: 'liberalPolicies' });
  });

  it('6 Fascist policies win for Fascists', () => {
    const s = legislate(makeGame({ deck: Array(17).fill(F), board: { fascist: 5 } }), id(1));
    assert.deepEqual(s.turn, { phase: 'gameOver', winner: 'fascist', reason: 'fascistPolicies' });
  });

  it('no actions are legal after game over', () => {
    const s = legislate(makeGame({ deck: Array(17).fill(L), board: { liberal: 4 } }), id(1));
    for (const p of s.players) assert.deepEqual(legalActions(s, p.id), []);
    assert.throws(
      () => act(s, { type: 'nominate', actorId: id(1), chancellorId: id(2) }),
      engineError('gameOver'),
    );
  });
});

describe('deck reshuffle', () => {
  it('reshuffles discard into draw when fewer than 3 remain after a session', () => {
    const base = makeGame({ deck: [L, L, L, F, F] });
    base.board.discardPile = Array(12).fill(F);
    const s = legislate(base, id(1));
    assert.equal(s.board.discardPile.length, 0);
    assert.equal(s.board.drawPile.length, 16);
    assert.ok(s.log.some((e) => e.type === 'deckReshuffled'));
    assert.equal(allCards(s), 17);
  });

  it('chaos reshuffles first when fewer than 3 cards remain', () => {
    const base = makeGame({ deck: [L, L], board: { electionTracker: 2 } });
    base.board.discardPile = Array(15).fill(F);
    const s = failElection(base, id(1));
    assert.equal(s.board.liberal + s.board.fascist, 1);
    assert.equal(allCards(s), 17);
  });
});

describe('veto', () => {
  const vetoReady = () => {
    const s = elect(makeGame({ deck: Array(17).fill(F), board: { fascist: 5 } }), id(1));
    return act(s, { type: 'discard', actorId: id(0), index: 0 });
  };

  it('is not available before 5 Fascist policies', () => {
    const s = act(elect(makeGame({ deck: Array(17).fill(F), board: { fascist: 4 } }), id(1)), {
      type: 'discard',
      actorId: id(0),
      index: 0,
    });
    assert.throws(
      () => act(s, { type: 'proposeVeto', actorId: id(1) }),
      engineError('notYourTurn'),
    );
  });

  it('Chancellor proposes, President must respond', () => {
    const s = act(vetoReady(), { type: 'proposeVeto', actorId: id(1) });
    assert.equal(s.turn.phase, 'vetoPending');
    assert.deepEqual(legalActions(s, id(1)), []);
    assert.deepEqual(
      legalActions(s, id(0)).map((a) => a.type),
      ['respondVeto', 'respondVeto'],
    );
  });

  it('accepted: both cards discarded, tracker +1, presidency moves on', () => {
    let s = act(vetoReady(), { type: 'proposeVeto', actorId: id(1) });
    const discardBefore = s.board.discardPile.length;
    s = act(s, { type: 'respondVeto', actorId: id(0), accept: true });
    assert.equal(s.board.fascist, 5);
    assert.equal(s.board.electionTracker, 1);
    assert.equal(s.board.discardPile.length, discardBefore + 2);
    assert.deepEqual(s.turn, { phase: 'nominating', presidentId: id(1) });
  });

  it('accepted veto at tracker 2 triggers chaos', () => {
    const base = elect(
      makeGame({ deck: Array(17).fill(L), board: { fascist: 5, electionTracker: 2 } }),
      id(1),
    );
    let s = act(base, { type: 'discard', actorId: id(0), index: 0 });
    s = act(s, { type: 'proposeVeto', actorId: id(1) });
    s = act(s, { type: 'respondVeto', actorId: id(0), accept: true });
    assert.equal(s.board.liberal, 1);
    assert.equal(s.board.electionTracker, 0);
    assert.equal(s.lastElected, null);
  });

  it('rejected: Chancellor must enact and cannot veto again', () => {
    let s = act(vetoReady(), { type: 'proposeVeto', actorId: id(1) });
    s = act(s, { type: 'respondVeto', actorId: id(0), accept: false });
    assert.equal(s.turn.phase, 'legislativeChancellor');
    assert.throws(
      () => act(s, { type: 'proposeVeto', actorId: id(1) }),
      engineError('notYourTurn'),
    );
    s = act(s, { type: 'discard', actorId: id(1), index: 0 });
    assert.deepEqual(s.turn, { phase: 'gameOver', winner: 'fascist', reason: 'fascistPolicies' });
  });

  it('logs proposal and response', () => {
    let s = act(vetoReady(), { type: 'proposeVeto', actorId: id(1) });
    s = act(s, { type: 'respondVeto', actorId: id(0), accept: false });
    assert.deepEqual(s.log.slice(-2), [
      { type: 'vetoProposed', chancellorId: id(1) },
      { type: 'vetoResolved', presidentId: id(0), accepted: false },
    ]);
  });
});

describe('claims', () => {
  const afterSession = () => legislate(makeGame({ deck: Array(17).fill(L) }), id(1));

  it('not available during a session', () => {
    const s = elect(makeGame(), id(1));
    assert.ok(!legalActions(s, id(0)).some((a) => a.type === 'claim'));
  });

  it('President claims 0..3 liberals, Chancellor 0..2, others nothing', () => {
    const s = afterSession();
    const claims = (pid: string) =>
      legalActions(s, pid).flatMap((a) => (a.type === 'claim' ? [a.liberals] : []));
    assert.deepEqual(claims(id(0)), [0, 1, 2, 3]);
    assert.deepEqual(claims(id(1)), [0, 1, 2]);
    assert.deepEqual(claims(id(2)), []);
  });

  it('records each claim once and logs it publicly', () => {
    let s = act(afterSession(), { type: 'claim', actorId: id(0), liberals: 1 });
    assert.deepEqual(s.sessions.at(-1)!.claims, { president: 1 });
    assert.deepEqual(s.log.at(-1), {
      type: 'claim',
      playerId: id(0),
      office: 'president',
      liberals: 1,
    });
    assert.throws(
      () => act(s, { type: 'claim', actorId: id(0), liberals: 2 }),
      engineError('notYourTurn'),
    );
    s = act(s, { type: 'claim', actorId: id(1), liberals: 0 });
    assert.deepEqual(s.sessions.at(-1)!.claims, { president: 1, chancellor: 0 });
  });

  it('claims do not change the turn', () => {
    const before = afterSession();
    const after = act(before, { type: 'claim', actorId: id(1), liberals: 2 });
    assert.deepEqual(after.turn, before.turn);
  });

  it('rejects out-of-range claims', () => {
    assert.throws(
      () => act(afterSession(), { type: 'claim', actorId: id(1), liberals: 3 }),
      engineError('invalidTarget'),
    );
  });
});
