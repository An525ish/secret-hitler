import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  legalActions,
  eligibleChancellors,
  powerForSlot,
  EngineError,
  type EngineErrorCode,
  type GameState,
  type Policy,
  type Role,
} from '@secret-hitler/core';
import { act, failElection, id, legislate, makeGame, presidentOf } from '../../helpers/fixtures.ts';

const F: Policy = 'fascist';
const engineError = (code: EngineErrorCode) => (e: unknown) =>
  e instanceof EngineError && e.code === code;

/** p0 is President and enacts a Fascist policy that lands on slot `fascistBefore + 1`. */
function withPower(count: number, fascistBefore: number, roles?: Role[]): GameState {
  return legislate(
    makeGame({
      count,
      ...(roles && { roles }),
      deck: Array(17).fill(F),
      board: { fascist: fascistBefore },
    }),
    id(1),
  );
}

describe('power table', () => {
  const table: Record<string, (string | null)[]> = {
    '5-6': [null, null, 'peek', 'execution', 'execution', null],
    '7-8': [null, 'investigate', 'specialElection', 'execution', 'execution', null],
    '9-10': ['investigate', 'investigate', 'specialElection', 'execution', 'execution', null],
  };
  for (const [band, powers] of Object.entries(table)) {
    for (const n of band.split('-').map(Number)) {
      it(`${n} players`, () => {
        assert.deepEqual(
          [1, 2, 3, 4, 5, 6].map((slot) => powerForSlot(n, slot)),
          powers,
        );
      });
    }
  }

  it('enacting onto a power slot enters the executive phase for the President', () => {
    const s = withPower(5, 2);
    assert.deepEqual(s.turn, {
      phase: 'executive',
      presidentId: id(0),
      chancellorId: id(1),
      power: 'peek',
    });
    assert.ok(!legalActions(s, id(1)).some((a) => a.type === 'usePower'));
  });

  it('a Liberal policy grants no power', () => {
    const s = legislate(
      makeGame({ deck: Array(17).fill('liberal'), board: { fascist: 3 } }),
      id(1),
    );
    assert.equal(s.turn.phase, 'nominating');
  });
});

describe('policy peek', () => {
  it('President acknowledges, order of the draw pile is unchanged', () => {
    const before = withPower(5, 2);
    const s = act(before, { type: 'usePower', actorId: id(0), targetId: null });
    assert.deepEqual(s.board.drawPile, before.board.drawPile);
    assert.deepEqual(s.log.at(-1), { type: 'peeked', presidentId: id(0) });
    assert.equal(presidentOf(s), id(1));
  });

  it('rejects a target', () => {
    assert.throws(
      () => act(withPower(5, 2), { type: 'usePower', actorId: id(0), targetId: id(2) }),
      engineError('invalidTarget'),
    );
  });
});

describe('investigate loyalty', () => {
  it('records party privately and logs only who was investigated', () => {
    const s = act(withPower(9, 0), { type: 'usePower', actorId: id(0), targetId: id(8) });
    assert.deepEqual(s.investigations, [{ presidentId: id(0), targetId: id(8), party: 'fascist' }]);
    assert.deepEqual(s.log.at(-1), { type: 'investigated', presidentId: id(0), targetId: id(8) });
  });

  it('Hitler shows as Fascist, Liberal as Liberal', () => {
    const hitler = act(withPower(7, 1), { type: 'usePower', actorId: id(0), targetId: id(6) });
    assert.equal(hitler.investigations[0]!.party, 'fascist');
    const liberal = act(withPower(7, 1), { type: 'usePower', actorId: id(0), targetId: id(2) });
    assert.equal(liberal.investigations[0]!.party, 'liberal');
  });

  it('cannot investigate self, dead, or the same player twice', () => {
    let s = withPower(9, 0);
    s.players[5]!.alive = false;
    assert.throws(
      () => act(s, { type: 'usePower', actorId: id(0), targetId: id(0) }),
      engineError('invalidTarget'),
    );
    assert.throws(
      () => act(s, { type: 'usePower', actorId: id(0), targetId: id(5) }),
      engineError('invalidTarget'),
    );
    assert.throws(
      () => act(s, { type: 'usePower', actorId: id(0), targetId: null }),
      engineError('invalidTarget'),
    );

    s = act(s, { type: 'usePower', actorId: id(0), targetId: id(3) });
    // Second Fascist policy (slot 2) is another investigation for 9 players.
    s = legislate(s, id(2));
    assert.equal(s.turn.phase, 'executive');
    assert.throws(
      () => act(s, { type: 'usePower', actorId: id(1), targetId: id(3) }),
      engineError('invalidTarget'),
    );
  });
});

describe('special election', () => {
  it('chosen player becomes President, then rotation resumes left of the caller', () => {
    let s = withPower(7, 2); // slot 3 = special election, p0 is caller
    s = act(s, { type: 'usePower', actorId: id(0), targetId: id(4) });
    assert.deepEqual(s.turn, { phase: 'nominating', presidentId: id(4) });
    assert.deepEqual(s.log.at(-1), {
      type: 'specialElection',
      presidentId: id(0),
      targetId: id(4),
    });

    s = failElection(s, id(2));
    assert.equal(presidentOf(s), id(1), 'resumes from the player left of the caller');
  });

  it('can pick the player who would have been next anyway', () => {
    let s = act(withPower(7, 2), { type: 'usePower', actorId: id(0), targetId: id(1) });
    assert.equal(presidentOf(s), id(1));
    s = failElection(s, id(2));
    assert.equal(presidentOf(s), id(1), 'p1 gets their regular turn too');
  });

  it('cannot pick self or a dead player', () => {
    const s = withPower(7, 2);
    s.players[3]!.alive = false;
    assert.throws(
      () => act(s, { type: 'usePower', actorId: id(0), targetId: id(0) }),
      engineError('invalidTarget'),
    );
    assert.throws(
      () => act(s, { type: 'usePower', actorId: id(0), targetId: id(3) }),
      engineError('invalidTarget'),
    );
  });
});

describe('execution', () => {
  it('kills the target, who can no longer act or be nominated', () => {
    let s = withPower(5, 3);
    s = act(s, { type: 'usePower', actorId: id(0), targetId: id(2) });
    assert.equal(s.players[2]!.alive, false);
    assert.deepEqual(s.log.at(-1), { type: 'executed', presidentId: id(0), targetId: id(2) });
    assert.deepEqual(legalActions(s, id(2)), []);
    assert.throws(
      () => act(s, { type: 'nominate', actorId: id(1), chancellorId: id(2) }),
      engineError('invalidTarget'),
    );
  });

  it('executed player is skipped in the rotation', () => {
    const s = act(withPower(5, 3), { type: 'usePower', actorId: id(0), targetId: id(1) });
    assert.equal(presidentOf(s), id(2));
  });

  it('executing Hitler wins for Liberals', () => {
    const s = act(withPower(5, 3), { type: 'usePower', actorId: id(0), targetId: id(4) });
    assert.deepEqual(s.turn, { phase: 'gameOver', winner: 'liberal', reason: 'hitlerExecuted' });
  });

  it('dropping to 5 alive relaxes term limits to the Chancellor only', () => {
    let s = withPower(7, 3); // p0 President, p1 Chancellor elected
    s = act(s, { type: 'usePower', actorId: id(0), targetId: id(5) });
    assert.equal(s.players.filter((p) => p.alive).length, 6);
    assert.ok(
      !legalActions(s, id(1)).some((a) => a.type === 'nominate' && a.chancellorId === id(0)),
    );

    s = failElection(s, id(2)); // p1 -> p2
    s = legislate(s, id(3)); // p2 + p3, slot 5 execution
    s = act(s, { type: 'usePower', actorId: id(2), targetId: id(4) });
    assert.equal(s.players.filter((p) => p.alive).length, 5);
    const eligible = eligibleChancellors(s, id(0));
    assert.ok(eligible.includes(id(2)), 'last President eligible at 5 alive');
    assert.ok(!eligible.includes(id(3)), 'last Chancellor still ineligible');
  });
});
