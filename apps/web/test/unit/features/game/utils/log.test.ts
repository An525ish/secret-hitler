import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyLogLine,
  formatLogEntry,
  logLines,
  logRounds,
  newLogLines,
} from '../../../../../features/game/utils/log.ts';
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

test('logRounds: each nomination after the first opens a round under its President', () => {
  const fresh = newGame();
  const first = presidentOf(fresh);
  const watcher = first === 'a' ? 'b' : 'a';
  assert.deepEqual(
    logRounds(view(fresh, watcher)).map((r) => [r.number, r.president, r.lines.length]),
    [[1, first.toUpperCase(), fresh.log.length]],
  );

  const failed = voteAll(nominateNext(fresh).state, 'nein');
  const second = presidentOf(failed);
  const rounds = logRounds(view(nominateNext(failed).state, watcher));
  assert.equal(rounds.length, 2);
  assert.equal(rounds[0]!.president, first.toUpperCase());
  assert.ok(rounds[0]!.lines.some((l) => l.text.startsWith('Election failed')));
  assert.equal(rounds[1]!.president, second.toUpperCase());
  assert.match(rounds[1]!.lines[0]!.text, /nominated/);
  assert.deepEqual(
    rounds.map((r) => r.key),
    ['round-1', 'round-2'],
  );
});

test('logRounds: a late claim joins the government the claimer sat in', () => {
  const fresh = newGame();
  const first = presidentOf(fresh);
  const chancellor = first === 'a' ? 'b' : 'a';
  const next = nominateNext(legislate(fresh, chancellor)).state;
  const late = play(next, { type: 'claim', actorId: first, liberals: 1 });
  const rounds = logRounds(view(late, 'c'));
  assert.equal(rounds.length, 2);
  assert.equal(rounds[0]!.lines.at(-1)!.claim?.office, 'president');
  assert.ok(rounds[1]!.lines.every((l) => !l.claim));
});

test('emptyLogLine: names the first President until the first nomination', () => {
  const fresh = newGame();
  const first = presidentOf(fresh);
  const watcher = first === 'a' ? 'b' : 'a';
  assert.equal(
    emptyLogLine(view(fresh, watcher)),
    `Nothing on record yet. ${first.toUpperCase()}, the first President, picks a Chancellor.`,
  );
  assert.equal(
    emptyLogLine(view(fresh, first)),
    'Nothing on record yet. You are the first President: pick a Chancellor.',
  );
  assert.equal(
    emptyLogLine({ ...view(fresh, watcher), log: [] }),
    'Nothing on record yet. The first President picks a Chancellor.',
  );
  assert.equal(emptyLogLine(view(nominateNext(fresh).state, watcher)), null);
});

test('newLogLines: every entry since the last view is read out, not just the newest', () => {
  const fresh = newGame();
  const chancellor = presidentOf(fresh) === 'a' ? 'b' : 'a';
  const session = view(legislate(fresh, chancellor), 'c');
  const lines = newLogLines(session, fresh.log.length);
  assert.equal(lines.length, session.log.length - fresh.log.length);
  assert.match(lines[0]!, /nominated/);
  assert.match(lines.at(-1)!, /policy enacted/);

  // The engine logs a reshuffle in the same update as the enactment that emptied the deck.
  const enacted = { type: 'policyEnacted', policy: 'fascist', chaos: false } as const;
  const reshuffled = {
    ...session,
    log: [...session.log, enacted, { type: 'deckReshuffled' } as const],
  };
  assert.deepEqual(newLogLines(reshuffled, session.log.length), [
    'Fascist policy enacted',
    'Deck reshuffled',
  ]);
  assert.deepEqual(newLogLines(session, session.log.length), []);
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
