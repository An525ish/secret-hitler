import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  claimActions,
  claimChoices,
  claimHandSize,
  claimSlip,
  lastOwnClaim,
  madeClaim,
  formatClaimLabel,
} from '../../../../../features/game/utils/claims.ts';
import { SEATS, legislate, newGame, play, presidentOf, view } from '../../../../helpers/views.ts';

test('claimSlip: name, office, Liberals first, and the spoken sentence', () => {
  const v = view(newGame(), 'a');
  const slip = (office: 'president' | 'chancellor', liberals: number) =>
    claimSlip({ type: 'claim', playerId: 'b', office, liberals }, v);

  assert.deepEqual(slip('president', 1), {
    name: 'B',
    office: 'president',
    hand: ['liberal', 'fascist', 'fascist'],
    sentence: 'B claims 1 Liberal and 2 Fascist as President',
  });
  assert.deepEqual(slip('president', 2).hand, ['liberal', 'liberal', 'fascist']);
  assert.equal(slip('president', 3).sentence, 'B claims 3 Liberal as President');
  assert.equal(slip('president', 0).sentence, 'B claims 3 Fascist as President');
  assert.deepEqual(slip('chancellor', 0).hand, ['fascist', 'fascist']);
  assert.equal(slip('chancellor', 1).sentence, 'B claims 1 Liberal and 1 Fascist as Chancellor');
  assert.equal(slip('chancellor', 2).sentence, 'B claims 2 Liberal as Chancellor');
});

test('formatClaimLabel: all Fascist, mixed, all Liberal', () => {
  assert.equal(formatClaimLabel(0, 3), '3 Fascist');
  assert.equal(formatClaimLabel(1, 3), '2F 1L');
  assert.equal(formatClaimLabel(2, 3), '1F 2L');
  assert.equal(formatClaimLabel(3, 3), '3 Liberal');
  assert.equal(formatClaimLabel(0, 2), '2 Fascist');
  assert.equal(formatClaimLabel(1, 2), '1F 1L');
  assert.equal(formatClaimLabel(2, 2), '2 Liberal');
});

test('claimChoices: hands Liberals first, labels, and button names that hold the label', () => {
  const president = presidentOf(newGame());
  const chancellor = SEATS.find((s) => s.id !== president)!.id;
  const state = legislate(newGame(), chancellor);

  assert.deepEqual(claimChoices(view(state, president)), [
    {
      liberals: 0,
      hand: ['fascist', 'fascist', 'fascist'],
      label: '3 Fascist',
      name: 'Claim 3 Fascist',
    },
    {
      liberals: 1,
      hand: ['liberal', 'fascist', 'fascist'],
      label: '2 Fascist, 1 Liberal',
      name: 'Claim 2 Fascist, 1 Liberal',
    },
    {
      liberals: 2,
      hand: ['liberal', 'liberal', 'fascist'],
      label: '1 Fascist, 2 Liberal',
      name: 'Claim 1 Fascist, 2 Liberal',
    },
    {
      liberals: 3,
      hand: ['liberal', 'liberal', 'liberal'],
      label: '3 Liberal',
      name: 'Claim 3 Liberal',
    },
  ]);
  assert.deepEqual(
    claimChoices(view(state, chancellor)).map((c) => [c.label, c.hand.length]),
    [
      ['2 Fascist', 2],
      ['1 Fascist, 1 Liberal', 2],
      ['2 Liberal', 2],
    ],
  );
  const bystander = SEATS.find((s) => s.id !== president && s.id !== chancellor)!.id;
  assert.deepEqual(claimChoices(view(state, bystander)), []);
});

test('claimActions: President 0..3 after a session, Chancellor 0..2, others none', () => {
  const president = presidentOf(newGame());
  const chancellor = SEATS.find((s) => s.id !== president)!.id;
  const state = legislate(newGame(), chancellor);

  assert.deepEqual(
    claimActions(view(state, president)).map((a) => a.liberals),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    claimActions(view(state, chancellor)).map((a) => a.liberals),
    [0, 1, 2],
  );

  for (const { id } of SEATS) {
    if (id === president || id === chancellor) continue;
    assert.deepEqual(claimActions(view(state, id)), []);
  }
});

test('claimActions: cleared after claiming; hand size matches office', () => {
  const president = presidentOf(newGame());
  const chancellor = SEATS.find((s) => s.id !== president)!.id;
  let state = legislate(newGame(), chancellor);

  assert.equal(claimHandSize(claimActions(view(state, president))), 3);
  assert.equal(claimHandSize(claimActions(view(state, chancellor))), 2);

  state = play(state, { type: 'claim', actorId: president, liberals: 1 });
  assert.deepEqual(claimActions(view(state, president)), []);
  assert.ok(claimActions(view(state, chancellor)).length > 0);
});

test('madeClaim: your own claim with the tiles it was picked from, nobody else', () => {
  const president = presidentOf(newGame());
  const chancellor = SEATS.find((s) => s.id !== president)!.id;
  const before = legislate(newGame(), chancellor);
  assert.equal(lastOwnClaim(view(before, president)), -1);

  const state = play(before, { type: 'claim', actorId: president, liberals: 1 });
  const mine = view(state, president);
  const at = lastOwnClaim(mine);
  assert.equal(at, state.log.length - 1);
  const made = madeClaim(mine, at)!;
  assert.equal(made.liberals, 1);
  assert.deepEqual(
    made.choices.map((c) => c.label),
    ['3 Fascist', '2 Fascist, 1 Liberal', '1 Fascist, 2 Liberal', '3 Liberal'],
  );
  assert.equal(made.choices[1]!.name, 'Claim 2 Fascist, 1 Liberal');

  assert.equal(lastOwnClaim(view(state, chancellor)), -1);
  assert.equal(madeClaim(view(state, chancellor), at), null);
  assert.equal(madeClaim(mine, at - 1), null);

  const both = play(state, { type: 'claim', actorId: chancellor, liberals: 2 });
  const theirs = view(both, chancellor);
  assert.deepEqual(
    madeClaim(theirs, lastOwnClaim(theirs))!.choices.map((c) => c.hand.length),
    [2, 2, 2],
  );
});
