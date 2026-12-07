import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legalActions, type Action, type GameState, type Power } from '@secret-hitler/core';
import {
  claimsBeside,
  closeUpFor,
  lastInvestigationIndex,
  type CloseUpKind,
} from '../../../../../features/game/utils/closeUp.ts';
import {
  SEATS,
  legislate,
  newGame,
  nominateNext,
  play,
  presidentOf,
  view,
  voteAll,
} from '../../../../helpers/views.ts';

const kindFor = (state: GameState, viewer: string, seenInvestigation = -1) =>
  closeUpFor({ game: view(state, viewer), seenInvestigation });

const kinds = (state: GameState) =>
  Object.fromEntries(state.players.map((p) => [p.id, kindFor(state, p.id)]));

/** Every seat gets `null` except the ones listed. */
const expected = (state: GameState, picks: Record<string, CloseUpKind>) =>
  Object.fromEntries(state.players.map((p) => [p.id, picks[p.id] ?? null]));

/** A real engine state in the executive phase, so the view's actions come from `legalActions`. */
function executive(power: Power, state = newGame(), presidentId = presidentOf(state)): GameState {
  const chancellorId = SEATS.find((s) => s.id !== presidentId)!.id;
  return { ...state, turn: { phase: 'executive', presidentId, chancellorId, power } };
}

/** The first move of the first seat that has one, so a seeded game always plays out the same. */
function nextMove(state: GameState): Action | undefined {
  for (const p of state.players) {
    const move = legalActions(state, p.id).find((a) => a.type !== 'claim');
    if (move) return move;
  }
  return undefined;
}

function playOut(start: GameState): GameState[] {
  const states = [start];
  let move = nextMove(start);
  while (move && states.length < 1000) {
    const next = play(states.at(-1)!, move);
    states.push(next);
    move = nextMove(next);
  }
  return states;
}

test('closeUpFor: nominating rises nothing, the President picks on the stage', () => {
  const state = newGame();
  assert.ok(legalActions(state, presidentOf(state)).some((a) => a.type === 'nominate'));
  assert.deepEqual(kinds(state), expected(state, {}));
});

test('closeUpFor: every living voter gets the vote until their ballot is in', () => {
  const { state } = nominateNext(newGame());
  const everyone = Object.fromEntries(SEATS.map((s) => [s.id, 'vote'] as const));
  assert.deepEqual(kinds(state), expected(state, everyone));
  const afterA = play(state, { type: 'vote', actorId: 'a', vote: 'ja' });
  assert.equal(kindFor(afterA, 'a'), null);
  assert.equal(kindFor(afterA, 'b'), 'vote');
});

test('closeUpFor: the President discards, then the Chancellor enacts, nobody else holds cards', () => {
  const { state: voting, chancellorId } = nominateNext(newGame());
  const discarding = voteAll(voting);
  const president = presidentOf(discarding);
  assert.deepEqual(kinds(discarding), expected(discarding, { [president]: 'discard' }));
  const enacting = play(discarding, { type: 'discard', actorId: president, index: 0 });
  assert.deepEqual(kinds(enacting), expected(enacting, { [chancellorId]: 'enact' }));
});

test('closeUpFor: the President answers a veto, the Chancellor holding the cards waits', () => {
  const { state: voting, chancellorId } = nominateNext(newGame());
  const elected = voteAll(voting);
  const president = presidentOf(elected);
  const enacting = play(elected, { type: 'discard', actorId: president, index: 0 });
  const unlocked = { ...enacting, board: { ...enacting.board, fascist: 5 } };
  const state = play(unlocked, { type: 'proposeVeto', actorId: chancellorId });
  assert.equal(state.turn.phase, 'vetoPending');
  assert.ok(view(state, chancellorId).hand);
  assert.deepEqual(kinds(state), expected(state, { [president]: 'veto' }));
});

test('closeUpFor: peek rises the deck for the President, targeted powers pick on the stage', () => {
  const peeking = executive('peek');
  assert.deepEqual(kinds(peeking), expected(peeking, { [presidentOf(peeking)]: 'peek' }));
  for (const power of ['investigate', 'specialElection', 'execution'] as const) {
    const state = executive(power);
    assert.deepEqual(kinds(state), expected(state, {}), power);
  }
});

test('closeUpFor: claims rise after the session, only for its officers, gone once claimed', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const chancellorId = SEATS.find((s) => s.id !== president)!.id;
  const state = legislate(fresh, chancellorId);
  assert.equal(state.turn.phase, 'nominating');
  assert.notEqual(presidentOf(state), president);
  assert.equal(kindFor(state, president), 'claims');
  for (const { id } of SEATS) {
    if (id !== president && id !== chancellorId) assert.equal(kindFor(state, id), null, id);
  }
  const claimed = play(state, { type: 'claim', actorId: president, liberals: 1 });
  assert.equal(kindFor(claimed, president), null);
});

test('closeUpFor: your turn outranks open claims, the peek included', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const chancellorId = SEATS.find((s) => s.id !== president)!.id;
  const afterSession = legislate(fresh, chancellorId);

  const voting = play(afterSession, nextMove(afterSession)!);
  assert.equal(voting.turn.phase, 'voting');
  assert.equal(kindFor(voting, president), 'vote');

  const peeking = executive('peek', afterSession, president);
  assert.ok(legalActions(peeking, president).some((a) => a.type === 'claim'));
  assert.equal(kindFor(peeking, president), 'peek');
});

test('claimsBeside: a phone tray holds one move, so open claims wait and rise on their own', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const chancellorId = SEATS.find((s) => s.id !== president)!.id;
  const afterSession = legislate(fresh, chancellorId);
  const voting = play(afterSession, nextMove(afterSession)!);
  const ballot = view(voting, president);
  assert.ok(legalActions(voting, president).some((a) => a.type === 'claim'));
  assert.equal(kindFor(voting, president), 'vote');

  assert.equal(claimsBeside('vote', ballot, 'compact'), false);
  assert.equal(claimsBeside('vote', ballot, 'medium'), true);
  assert.equal(claimsBeside('vote', ballot, 'wide'), true);

  const voted = play(voting, { type: 'vote', actorId: president, vote: 'ja' });
  assert.equal(kindFor(voted, president), 'claims');

  const peeking = view(executive('peek', afterSession, president), president);
  assert.equal(claimsBeside('peek', peeking, 'compact'), false);
  assert.equal(claimsBeside('peek', peeking, 'medium'), true);
  // A phone on its side (915 × 412, a 240 px box) holds one move too; a 1280 × 800 box doesn't.
  assert.equal(claimsBeside('peek', peeking, 'medium', 240), false);
  assert.equal(claimsBeside('vote', ballot, 'medium', 240), false);
  assert.equal(claimsBeside('peek', peeking, 'wide', 628), true);
});

test('claimsBeside: only a turn tray with open claims carries them', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const chancellorId = SEATS.find((s) => s.id !== president)!.id;
  const afterSession = legislate(fresh, chancellorId);
  const voting = play(afterSession, nextMove(afterSession)!);
  const bystander = SEATS.find((s) => s.id !== president && s.id !== chancellorId)!.id;

  assert.equal(kindFor(voting, bystander), 'vote');
  assert.equal(claimsBeside('vote', view(voting, bystander), 'medium'), false);
  for (const kind of ['claims', 'gameOver', 'investigation'] as const) {
    assert.equal(claimsBeside(kind, view(afterSession, president), 'wide'), false, kind);
  }
});

test('closeUpFor: a President using a targeted power keeps their open claims under the stage', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const chancellorId = SEATS.find((s) => s.id !== president)!.id;
  const afterSession = legislate(fresh, chancellorId);

  for (const power of ['investigate', 'specialElection', 'execution'] as const) {
    const state = executive(power, afterSession, president);
    const moves = legalActions(state, president);
    assert.ok(
      moves.some((a) => a.type === 'usePower'),
      power,
    );
    assert.ok(
      moves.some((a) => a.type === 'claim'),
      power,
    );
    assert.equal(kindFor(state, president), 'claims', power);

    const claimed = play(state, { type: 'claim', actorId: president, liberals: 1 });
    assert.equal(claimed.turn.phase, 'executive', power);
    assert.equal(kindFor(claimed, president), null, power);
  }
});

test('closeUpFor: a Chancellor nominating next keeps their open claims under the stage', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const next = presidentOf(legislate(fresh, SEATS.find((s) => s.id !== president)!.id));
  assert.notEqual(next, president);

  const state = legislate(fresh, next);
  assert.equal(state.turn.phase, 'nominating');
  assert.equal(presidentOf(state), next);
  const moves = legalActions(state, next);
  assert.ok(moves.some((a) => a.type === 'nominate'));
  assert.ok(moves.some((a) => a.type === 'claim'));
  assert.equal(kindFor(state, next), 'claims');
  assert.equal(kindFor(state, president), 'claims');

  const claimed = play(state, { type: 'claim', actorId: next, liberals: 0 });
  assert.equal(kindFor(claimed, next), null);
});

test('closeUpFor: an unseen investigation comes first until the President closes it', () => {
  const state = executive('investigate');
  const president = presidentOf(state);
  const targetId = SEATS.find((s) => s.id !== president)!.id;
  const after = play(state, { type: 'usePower', actorId: president, targetId });
  const at = lastInvestigationIndex(view(after, president));
  assert.deepEqual(after.log[at], { type: 'investigated', presidentId: president, targetId });

  assert.equal(kindFor(after, president), 'investigation');
  assert.equal(kindFor(after, president, at), null);
  for (const { id } of SEATS) {
    if (id !== president) assert.equal(kindFor(after, id), null, id);
  }

  const voting = play(after, nextMove(after)!);
  assert.equal(kindFor(voting, president), 'investigation');
  assert.equal(kindFor(voting, president, at), 'vote');
});

test('closeUpFor: the dead get nothing to do while the living vote', () => {
  const state = executive('execution');
  const president = presidentOf(state);
  const victim = state.players.find((p) => p.id !== president && p.role !== 'hitler')!.id;
  const after = play(state, { type: 'usePower', actorId: president, targetId: victim });
  const voting = play(after, nextMove(after)!);
  assert.equal(voting.turn.phase, 'voting');
  assert.equal(kindFor(voting, victim), null);
  for (const p of voting.players) {
    if (p.alive) assert.equal(kindFor(voting, p.id), 'vote', p.id);
  }
});

for (const n of [5, 7, 10]) {
  test(`closeUpFor: a full ${n}-player game sees all close-up kinds`, () => {
    const states = playOut(newGame(n));
    const last = states.at(-1)!;
    assert.equal(last.turn.phase, 'gameOver');

    const seen = new Set<CloseUpKind | null>();
    for (const state of states) {
      for (const { id } of state.players) {
        seen.add(kindFor(state, id, lastInvestigationIndex(view(state, id))));
      }
    }
    for (const kind of ['vote', 'discard', 'enact', 'claims', 'gameOver'] as const) {
      assert.ok(seen.has(kind), `a seat saw ${kind}`);
    }
    for (const { id } of last.players) {
      assert.equal(kindFor(last, id, lastInvestigationIndex(view(last, id))), 'gameOver', id);
    }
  });
}
