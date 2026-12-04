import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { project, type GameState, type Policy, type Role } from '@secret-hitler/core';
import { act, elect, id, legislate, makeGame } from '../../helpers/fixtures.ts';

const F: Policy = 'fascist';
const L: Policy = 'liberal';
const knownRoles = (s: GameState, viewer: string) =>
  Object.fromEntries(project(s, viewer).players.flatMap((p) => (p.role ? [[p.id, p.role]] : [])));

describe('projection: night-phase knowledge', () => {
  // 5 players: p0-p2 liberal, p3 fascist, p4 Hitler
  const five = makeGame({ count: 5 });
  // 7 players: p0-p3 liberal, p4-p5 fascist, p6 Hitler
  const seven = makeGame({ count: 7 });

  it('Liberal sees only their own role', () => {
    assert.deepEqual(knownRoles(five, id(0)), { p0: 'liberal' });
  });

  it('Fascist sees all Fascists and Hitler, not Liberals', () => {
    assert.deepEqual(knownRoles(seven, id(4)), { p4: 'fascist', p5: 'fascist', p6: 'hitler' });
    assert.deepEqual(knownRoles(five, id(3)), { p3: 'fascist', p4: 'hitler' });
  });

  it('Hitler knows the Fascist at 5-6 players', () => {
    assert.deepEqual(knownRoles(five, id(4)), { p3: 'fascist', p4: 'hitler' });
    assert.deepEqual(knownRoles(makeGame({ count: 6 }), id(5)), { p4: 'fascist', p5: 'hitler' });
  });

  it('Hitler knows nobody at 7+ players', () => {
    assert.deepEqual(knownRoles(seven, id(6)), { p6: 'hitler' });
    assert.deepEqual(knownRoles(makeGame({ count: 10 }), id(9)), { p9: 'hitler' });
  });

  it('table and unknown viewers see no roles and have no actions', () => {
    for (const viewer of ['table', 'stranger']) {
      const view = project(five, viewer);
      assert.deepEqual(knownRoles(five, viewer), {});
      assert.equal(view.viewerId, null);
      assert.deepEqual(view.actions, []);
      assert.deepEqual(view.mySessions, []);
    }
  });

  it('party mirrors known role', () => {
    const view = project(five, id(3));
    assert.equal(view.players[4]!.party, 'fascist');
    assert.equal(view.players[0]!.party, null);
  });

  it('game over reveals every role to everyone', () => {
    const over = legislate(makeGame({ deck: Array(17).fill(L), board: { liberal: 4 } }), id(1));
    const roles: Role[] = ['liberal', 'liberal', 'liberal', 'fascist', 'hitler'];
    for (const viewer of [id(0), 'table']) {
      assert.deepEqual(
        project(over, viewer).players.map((p) => p.role),
        roles,
      );
    }
    assert.equal(project(over, 'table').winner, 'liberal');
    assert.equal(project(over, 'table').winReason, 'liberalPolicies');
  });
});

describe('projection: votes', () => {
  it('only shows who has voted until the election resolves', () => {
    let s = act(makeGame(), { type: 'nominate', actorId: id(0), chancellorId: id(1) });
    s = act(s, { type: 'vote', actorId: id(2), vote: 'nein' });
    const view = project(s, id(0));
    assert.deepEqual(
      view.players.map((p) => p.hasVoted),
      [false, false, true, false, false],
    );
    const { actions: _ownBallotOptions, ...rest } = view;
    assert.ok(!JSON.stringify(rest).includes('nein'), 'ballot contents never leak mid-vote');
    assert.equal(view.chancellorId, id(1));
  });
});

describe('projection: cards', () => {
  const session = () => elect(makeGame({ deck: [F, L, F, ...Array(14).fill(F)] }), id(1));

  it('President sees their 3-card hand, nobody else does', () => {
    const s = session();
    assert.deepEqual(project(s, id(0)).hand, [F, L, F]);
    for (const viewer of [id(1), id(2), 'table']) assert.equal(project(s, viewer).hand, null);
  });

  it('Chancellor sees 2 cards after the President discards; President no longer does', () => {
    const s = act(session(), { type: 'discard', actorId: id(0), index: 1 });
    assert.deepEqual(project(s, id(1)).hand, [F, F]);
    assert.equal(project(s, id(0)).hand, null);
  });

  it('Chancellor keeps the hand while a veto is pending', () => {
    let s = elect(makeGame({ deck: Array(17).fill(F), board: { fascist: 5 } }), id(1));
    s = act(s, { type: 'discard', actorId: id(0), index: 0 });
    s = act(s, { type: 'proposeVeto', actorId: id(1) });
    assert.deepEqual(project(s, id(1)).hand, [F, F]);
    assert.equal(project(s, id(0)).hand, null);
  });

  it('only counts of draw and discard piles are public', () => {
    const view = project(session(), 'table');
    assert.equal(view.board.drawCount, 14);
    assert.equal(view.board.discardCount, 0);
    assert.ok(!('drawPile' in view.board));
  });

  it('peek shows the top 3 to the President only', () => {
    const s = legislate(
      makeGame({ deck: [F, F, F, L, F, L, ...Array(11).fill(F)], board: { fascist: 2 } }),
      id(1),
    );
    assert.equal(s.turn.phase, 'executive');
    assert.deepEqual(project(s, id(0)).peek, [L, F, L]);
    assert.equal(project(s, id(1)).peek, null);
    assert.equal(project(s, 'table').peek, null);
  });

  it('session history shows each officer only what they saw', () => {
    const s = legislate(makeGame({ deck: [L, F, F, ...Array(14).fill(F)] }), id(1));
    assert.deepEqual(project(s, id(0)).mySessions, [
      { office: 'president', presidentId: id(0), chancellorId: id(1), seen: [L, F, F], enacted: F },
    ]);
    assert.deepEqual(project(s, id(1)).mySessions, [
      { office: 'chancellor', presidentId: id(0), chancellorId: id(1), seen: [F, F], enacted: F },
    ]);
    assert.deepEqual(project(s, id(2)).mySessions, []);
  });
});

describe('projection: investigations', () => {
  it('investigated party is visible to the investigating President only', () => {
    let s = legislate(makeGame({ count: 9, deck: Array(17).fill(F) }), id(1));
    s = act(s, { type: 'usePower', actorId: id(0), targetId: id(2) });
    assert.equal(project(s, id(0)).players[2]!.party, 'liberal');
    assert.equal(project(s, id(0)).players[2]!.role, null, 'party only, never role');
    assert.equal(project(s, id(1)).players[2]!.party, null);
    assert.equal(project(s, 'table').players[2]!.investigated, true);
  });
});

describe('projection: actions and safety', () => {
  it('actions are the viewer’s legal actions only', () => {
    const s = makeGame();
    assert.equal(project(s, id(0)).actions.length, 4);
    assert.deepEqual(project(s, id(1)).actions, []);
  });

  it('view is detached from state', () => {
    const s = session();
    const view = project(s, id(0));
    view.hand!.push(L);
    view.log.push({ type: 'deckReshuffled' });
    assert.equal(s.turn.phase === 'legislativePresident' && s.turn.hand.length, 3);
    assert.equal(s.log.at(-1)!.type, 'election');
  });

  function session() {
    return elect(makeGame(), id(1));
  }
});
