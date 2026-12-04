import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  claimActions,
  claimHandSize,
  formatClaimLabel,
} from '../../../../../features/game/utils/claims.ts';
import { SEATS, legislate, newGame, play, presidentOf, view } from '../../../../helpers/views.ts';

test('formatClaimLabel: all Fascist, mixed, all Liberal', () => {
  assert.equal(formatClaimLabel(0, 3), '3 Fascist');
  assert.equal(formatClaimLabel(1, 3), '2F 1L');
  assert.equal(formatClaimLabel(2, 3), '1F 2L');
  assert.equal(formatClaimLabel(3, 3), '3 Liberal');
  assert.equal(formatClaimLabel(0, 2), '2 Fascist');
  assert.equal(formatClaimLabel(1, 2), '1F 1L');
  assert.equal(formatClaimLabel(2, 2), '2 Liberal');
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
