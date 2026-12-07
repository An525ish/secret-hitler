import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import type { GameState } from '@secret-hitler/core';
import { playerRecord, type RecordFact } from '../../../../../features/game/utils/playerRecord.ts';
import {
  entries,
  fascistDeck,
  limitedPresident,
  runUntil,
  sevenSeatGame,
  story,
  termLimitedIn,
} from '../../../../helpers/records.ts';
import { SEATS, presidentOf, view } from '../../../../helpers/views.ts';

const facts = (state: GameState, id: string): RecordFact[] =>
  playerRecord(view(state, id), id).rounds.flatMap((r) => r.facts);

const { midGame, fullGame } = sevenSeatGame();

test('playerRecord: nobody has moves before the first nomination', () => {
  const { start } = story();
  const president = presidentOf(start);
  for (const { id } of SEATS) {
    const record = playerRecord(view(start, 'a'), id);
    assert.deepEqual(record.rounds, []);
    assert.deepEqual(record.status, id === president ? ['president'] : []);
  }
});

test('playerRecord: offices, votes and claims, grouped by round, newest first', () => {
  const { president, chancellor, policy, next, nominee, states } = story();
  const record = playerRecord(view(states.failed, 'a'), president);

  assert.deepEqual(record.rounds, [
    {
      key: 'r2',
      round: 2,
      facts: [{ kind: 'vote', vote: 'nein', presidentId: next, chancellorId: nominee }],
    },
    {
      key: 'r1',
      round: 1,
      facts: [
        {
          kind: 'office',
          office: 'president',
          partnerId: chancellor,
          tally: { ja: 5, nein: 0 },
          outcome: policy,
        },
        { kind: 'vote', vote: 'ja', presidentId: president, chancellorId: chancellor },
        { kind: 'claim', office: 'president', liberals: 1 },
      ],
    },
  ]);
});

test('playerRecord: the Chancellor’s side of the same government, and their claim', () => {
  const { president, chancellor, policy, states } = story();
  const first = playerRecord(view(states.failed, chancellor), chancellor).rounds.at(-1);
  assert.deepEqual(first?.facts[0], {
    kind: 'office',
    office: 'chancellor',
    partnerId: president,
    tally: { ja: 5, nein: 0 },
    outcome: policy,
  });
  assert.ok(
    first?.facts.some((f) =>
      isDeepStrictEqual(f, { kind: 'claim', office: 'chancellor', liberals: 0 }),
    ),
  );
});

test('playerRecord: a failed election is on both candidates’ records', () => {
  const { next, nominee, states } = story();
  for (const id of [next, nominee]) {
    const office = facts(states.failed, id).find((f) => f.kind === 'office');
    assert.equal(office?.kind === 'office' && office.outcome, 'failed', id);
  }
});

test('playerRecord: a vote still open shows no ballots and no tally', () => {
  const { next, nominee, states } = story();
  for (const { id } of SEATS) {
    const record = playerRecord(view(states.halfVoted, id), id);
    const voted = record.rounds.filter((r) => r.facts.some((f) => f.kind === 'vote'));
    assert.deepEqual(
      voted.map((r) => r.round),
      [1],
      id,
    );
  }
  const office = facts(states.halfVoted, next).find((f) => f.kind === 'office');
  assert.equal(office?.kind === 'office' && office.tally, null);
  assert.deepEqual(playerRecord(view(states.halfVoted, 'a'), nominee).status, ['nominee']);
  assert.deepEqual(playerRecord(view(states.halfVoted, 'a'), next).status, ['president']);
});

test('playerRecord: the sitting government and who is term-limited now', () => {
  const { president, chancellor, states } = story();
  const sitting = view(states.elected, 'a');
  assert.deepEqual(playerRecord(sitting, president).status, ['president']);
  assert.deepEqual(playerRecord(sitting, chancellor).status, ['chancellor']);

  assert.ok(!playerRecord(view(states.claimed, 'a'), president).status.includes('termLimited'));
});

test('playerRecord: term-limited while a President nominates, but never the President', () => {
  const state = limitedPresident();
  const president = presidentOf(state);
  const others = termLimitedIn(state).filter((id) => id !== president);
  assert.ok(others.length > 0);
  for (const id of others) {
    assert.deepEqual(playerRecord(view(state, 'a'), id).status, ['termLimited'], id);
  }
  assert.deepEqual(playerRecord(view(state, 'a'), president).status, ['president']);
});

test('playerRecord: targeted powers are on both players’ records, never a result', () => {
  const [investigated] = entries(fullGame, 'investigated');
  const [special] = entries(fullGame, 'specialElection');
  assert.ok(investigated && special);
  const hasFact = (id: string, fact: RecordFact) =>
    facts(fullGame, id).some((f) => isDeepStrictEqual(f, fact));
  const { presidentId: by, targetId: on } = investigated;
  assert.ok(hasFact(by, { kind: 'power', power: 'investigate', targetId: on }));
  assert.ok(hasFact(on, { kind: 'targeted', power: 'investigate', presidentId: by }));
  const { presidentId: caller, targetId: picked } = special;
  assert.ok(hasFact(caller, { kind: 'power', power: 'specialElection', targetId: picked }));
  assert.ok(hasFact(picked, { kind: 'targeted', power: 'specialElection', presidentId: caller }));
});

test('playerRecord: executions, on the executioner and the executed', () => {
  const executions = entries(fullGame, 'executed');
  assert.equal(executions.length, 2);
  for (const { presidentId, targetId } of executions) {
    assert.ok(playerRecord(view(fullGame, presidentId), targetId).status.includes('executed'));
    assert.ok(
      facts(fullGame, targetId).some(
        (f) => f.kind === 'targeted' && f.power === 'execution' && f.presidentId === presidentId,
      ),
    );
  }
});

test('playerRecord: a peek has no target', () => {
  const state = runUntil(fascistDeck(5), (s) => entries(s, 'peeked').length > 0);
  const [entry] = entries(state, 'peeked');
  assert.ok(entry);
  const all = facts(state, entry.presidentId);
  assert.ok(
    all.some((f) => isDeepStrictEqual(f, { kind: 'power', power: 'peek', targetId: null })),
  );
});

test('playerRecord: an accepted veto is the government’s outcome', () => {
  const vetoes = entries(fullGame, 'vetoResolved').filter((e) => e.accepted);
  assert.ok(vetoes.length > 0);
  for (const { presidentId } of vetoes) {
    assert.ok(
      facts(fullGame, presidentId).some((f) => f.kind === 'office' && f.outcome === 'vetoed'),
    );
  }
});

test('playerRecord: roles appear only at game over', () => {
  for (const { id } of midGame.players) {
    const seen = midGame.players.map((v) => playerRecord(view(midGame, v.id), id).role);
    assert.ok(
      seen.every((role) => role === null),
      id,
    );
  }
  for (const { id, role } of fullGame.players) {
    assert.equal(playerRecord(view(fullGame, 'a'), id).role, role);
  }
});

test('playerRecord: nothing secret, so every viewer reads the same record', () => {
  const roles = (state: GameState, viewer: string) =>
    view(state, viewer).players.map((p) => p.role);
  assert.ok(
    midGame.players.some((v) => !isDeepStrictEqual(roles(midGame, v.id), roles(midGame, 'a'))),
    'viewers do hold different secrets',
  );
  const { states } = story();
  for (const state of [...Object.values(states), midGame, fullGame]) {
    for (const { id } of state.players) {
      const seen = state.players.map(({ id: viewer }) => playerRecord(view(state, viewer), id));
      for (const each of seen) assert.deepEqual(each, seen[0], `${id} in ${state.turn.phase}`);
    }
  }
});
