import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatLogEntry, logLines } from '../../../../../features/game/utils/log.ts';
import {
  legislate,
  newGame,
  nominateNext,
  play,
  presidentOf,
  view,
  voteAll,
} from '../../../../helpers/views.ts';

test('formatLogEntry: nomination, election, enactment, and claim', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const { state: nominated, chancellorId } = nominateNext(fresh);
  const afterVote = voteAll(nominated);
  const afterSession = legislate(fresh, chancellorId);
  const claimed = play(afterSession, {
    type: 'claim',
    actorId: president,
    liberals: 1,
  });

  const v = view(claimed, 'a');
  const named = (id: string) => id.toUpperCase();

  assert.equal(
    formatLogEntry(
      { type: 'nominated', presidentId: president, chancellorId },
      view(nominated, 'a'),
    ),
    `${named(president)} nominated ${named(chancellorId)}`,
  );
  assert.match(
    formatLogEntry(
      afterVote.log.find((e) => e.type === 'election')!,
      view(afterVote, 'a'),
    ),
    new RegExp(`Elected ${named(president)} and ${named(chancellorId)}`),
  );
  assert.equal(
    formatLogEntry({ type: 'policyEnacted', policy: 'liberal', chaos: false }, v),
    'Liberal policy enacted',
  );
  assert.equal(
    formatLogEntry({ type: 'claim', playerId: president, office: 'president', liberals: 1 }, v),
    `${named(president)} claims 1 Liberal and 2 Fascist as President`,
  );
});

test('logLines: covers the public trail of a finished session', () => {
  const president = presidentOf(newGame());
  const chancellor = president === 'a' ? 'b' : 'a';
  const state = play(legislate(newGame(), chancellor), {
    type: 'claim',
    actorId: chancellor,
    liberals: 0,
  });
  const all = logLines(view(state, 'a'));
  const lines = all.map((l) => l.text);
  assert.ok(lines.some((t) => t.includes('nominated')));
  assert.ok(lines.some((t) => t.includes('Elected') || t.includes('Election failed')));
  assert.ok(lines.some((t) => /policy enacted/i.test(t)));
  assert.ok(lines.some((t) => t.includes('claims 2 Fascist as Chancellor')));

  const claims = all.filter((l) => l.claim);
  assert.equal(claims.length, 1);
  assert.deepEqual(claims[0]!.claim!.hand, ['fascist', 'fascist']);
  assert.equal(claims[0]!.claim!.office, 'chancellor');
  assert.equal(claims[0]!.claim!.sentence, claims[0]!.text);
});

test('formatLogEntry: game over names the winning team and reason', () => {
  const v = view(newGame(), 'a');
  assert.equal(
    formatLogEntry(
      { type: 'gameOver', winner: 'liberal', reason: 'hitlerExecuted' },
      { ...v, winner: 'liberal', winReason: 'hitlerExecuted' },
    ),
    'Liberals win. Hitler was executed.',
  );
});
