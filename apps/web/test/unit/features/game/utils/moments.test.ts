import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MOMENT_MS,
  MOMENT_STAGE,
  momentCue,
  momentsSince,
} from '../../../../../features/game/utils/moments.ts';
import {
  legislate,
  newGame,
  nominateNext,
  presidentOf,
  SEATS,
  view,
  voteAll,
} from '../../../../helpers/views.ts';

test('MOMENT_MS: beats end on their own after 4 to 5 s; the win stays until someone continues', () => {
  for (const kind of ['vote', 'enact', 'execution'] as const) {
    const ms = MOMENT_MS[kind];
    assert.ok(ms !== null && ms >= 4000 && ms <= 5000, kind);
  }
  assert.equal(MOMENT_MS.win, null);
});

test('momentsSince: nothing big at the start of a game', () => {
  assert.deepEqual(momentsSince(view(newGame(), 'a').log, 0), []);
});

test('momentsSince: a failed vote is one moment with every ballot', () => {
  const { state } = nominateNext(newGame());
  const after = view(voteAll(state, 'nein'), 'a');
  const moments = momentsSince(after.log, view(state, 'a').log.length);
  assert.equal(moments.length, 1);
  const [vote] = moments;
  assert.equal(vote?.kind, 'vote');
  assert.ok(vote?.kind === 'vote' && !vote.passed);
  assert.equal(Object.keys(vote.kind === 'vote' ? vote.votes : {}).length, SEATS.length);
});

test('momentsSince: a full session yields the vote, then the enactment, in log order', () => {
  const fresh = newGame();
  const chancellor = SEATS.find((s) => s.id !== presidentOf(fresh))!.id;
  const after = view(legislate(fresh, chancellor), 'a');
  const moments = momentsSince(after.log, 0);
  assert.deepEqual(
    moments.map((m) => m.kind),
    ['vote', 'enact'],
  );
  assert.ok(moments[0]!.at < moments[1]!.at);
});

test('momentsSince: only entries from `from` on, so a moment never plays twice', () => {
  const fresh = newGame();
  const chancellor = SEATS.find((s) => s.id !== presidentOf(fresh))!.id;
  const log = view(legislate(fresh, chancellor), 'a').log;
  const [, enact] = momentsSince(log, 0);
  assert.deepEqual(momentsSince(log, enact!.at), [enact]);
  assert.deepEqual(momentsSince(log, enact!.at + 1), []);
});

test('momentsSince: a shorter log than what was seen means a new game, read from the top', () => {
  const log = view(newGame(), 'a').log;
  assert.deepEqual(momentsSince(log, 99), []);
  const ended = [
    ...log,
    { type: 'gameOver' as const, winner: 'liberal' as const, reason: 'hitlerExecuted' as const },
  ];
  assert.deepEqual(momentsSince(ended, 99), [
    { kind: 'win', at: 1, winner: 'liberal', reason: 'hitlerExecuted' },
  ]);
});

test('momentCue: three failed elections open with the chaos cue, a government with enact', () => {
  let chaos = newGame();
  for (let i = 0; i < 3; i++) chaos = voteAll(nominateNext(chaos).state, 'nein');
  const forced = momentsSince(view(chaos, 'a').log, 0).filter((m) => m.kind === 'enact');
  assert.deepEqual(forced.map(momentCue), ['chaos']);

  const fresh = newGame();
  const chancellor = SEATS.find((s) => s.id !== presidentOf(fresh))!.id;
  const session = momentsSince(view(legislate(fresh, chancellor), 'a').log, 0);
  assert.deepEqual(session.map(momentCue), ['vote', 'enact']);
});

test('MOMENT_STAGE: the vote keeps the table in view, the other moments take the frame', () => {
  assert.deepEqual(MOMENT_STAGE, {
    vote: { target: { kind: 'wide' }, zoom: 1, cover: 'caption', grade: 'none' },
    enact: { target: { kind: 'wide' }, zoom: 1, cover: 'full', grade: 'none' },
    execution: { target: { kind: 'subject' }, zoom: 1.4, cover: 'full', grade: 'execution' },
    win: { target: { kind: 'crane' }, zoom: 0.94, cover: 'full', grade: 'none' },
  });
});
