import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameState, Power } from '@secret-hitler/core';
import {
  CLOSEUP_COVER,
  DRIFT,
  Z,
  coverFor,
  shotFor,
  type Grade,
  type Shot,
  type ShotInput,
  type ShotTarget,
  type Tier,
} from '../../../../../features/game/utils/camera.ts';
import { momentsSince } from '../../../../../features/game/utils/moments.ts';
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

type Extra = Partial<Pick<ShotInput, 'selected' | 'moment'>>;

/** The table is `'table'` to the engine and `null` to the camera. */
const shot = (state: GameState, viewer: string, extra: Extra = {}): Shot =>
  shotFor({
    game: view(state, viewer),
    viewer: viewer === 'table' ? null : viewer,
    selected: null,
    moment: null,
    ...extra,
  });

/** Everything but the key, so each row of the shot table reads as data. */
const framed = ({ target, zoom, drift, grade }: Shot) => ({ target, zoom, drift, grade });

const WIDE: ShotTarget = { kind: 'wide' };
const CRANE: ShotTarget = { kind: 'crane' };
const seat = (id: string): ShotTarget => ({ kind: 'seat', id });
const pair = (a: string, b: string): ShotTarget => ({ kind: 'pair', a, b });
const still = (target: ShotTarget, zoom: number, grade: Grade = 'none') => ({
  target,
  zoom,
  drift: false,
  grade,
});
const waiting = (target: ShotTarget, zoom: number = Z.waiting, grade: Grade = 'none') => ({
  target,
  zoom,
  drift: true,
  grade,
});

const other = (id: string) => SEATS.find((s) => s.id !== id)!.id;

/** Every seat except `skip`, plus the table. */
const watchers = (state: GameState, ...skip: string[]) => [
  ...state.players.map((p) => p.id).filter((id) => !skip.includes(id)),
  'table',
];

/** A real engine state in the executive phase, so the view's actions come from `legalActions`. */
function executive(power: Power, state = newGame(), presidentId = presidentOf(state)): GameState {
  const chancellorId = other(presidentId);
  return { ...state, turn: { phase: 'executive', presidentId, chancellorId, power } };
}

test('Z, DRIFT and coverFor: the zoom ladder, the drift, the cover per tier and close-up', () => {
  assert.deepEqual(Z, {
    wide: 1,
    crane: 0.94,
    waiting: 1.25,
    target: 1.35,
    deck: 1.4,
    pairMax: 1.4,
    max: 1.6,
  });
  assert.equal(DRIFT, 0.04);
  assert.deepEqual(CLOSEUP_COVER, {
    compact: { turn: 0.5, claims: 0.22, gameOver: 0.7 },
    medium: { turn: 0.42, claims: 0.2, gameOver: 0.55 },
    wide: { turn: 0.38, claims: 0.18, gameOver: 0.5 },
    table: { turn: 0, claims: 0, gameOver: 0.45 },
  });
  const tiers: Tier[] = ['compact', 'medium', 'wide', 'table'];
  for (const tier of tiers) {
    const cover = CLOSEUP_COVER[tier];
    assert.equal(coverFor(null, tier, 'nominating'), 0, tier);
    assert.equal(coverFor('claims', tier, 'nominating'), cover.claims, tier);
    for (const kind of ['investigation', 'vote', 'discard', 'enact', 'veto', 'peek'] as const) {
      assert.equal(coverFor(kind, tier, 'voting'), cover.turn, `${tier} ${kind}`);
    }
    for (const kind of [null, 'gameOver', 'investigation', 'claims'] as const) {
      assert.equal(coverFor(kind, tier, 'gameOver'), cover.gameOver, `${tier} ${kind}`);
    }
  }
});

test('shotFor: nominating goes wide, then to the pick; the rest wait on the President', () => {
  const state = newGame();
  const president = presidentOf(state);
  assert.deepEqual(framed(shot(state, president)), still(WIDE, Z.wide));
  for (const id of watchers(state, president)) {
    assert.deepEqual(framed(shot(state, id)), waiting(seat(president)), id);
  }
  const pick = other(president);
  assert.deepEqual(
    framed(shot(state, president, { selected: pick })),
    still(seat(pick), Z.waiting),
  );
  assert.deepEqual(framed(shot(state, president, { selected: president })), still(WIDE, Z.wide));
  assert.deepEqual(framed(shot(state, pick, { selected: pick })), waiting(seat(president)));
});

test('shotFor: keys repeat for the same situation and change with the pick', () => {
  const state = newGame();
  const president = presidentOf(state);
  const x = other(president);
  const y = SEATS.find((s) => s.id !== president && s.id !== x)!.id;
  const picked = shot(state, president, { selected: x }).key;
  const { length } = view(state, president).log;
  assert.equal(picked, `nominating:${length}:seat-${x}:${x}`);
  assert.equal(picked, shot(state, president, { selected: x }).key);
  assert.notEqual(picked, shot(state, president, { selected: y }).key);
  assert.notEqual(picked, shot(state, president).key);
  assert.equal(shot(state, president, { selected: president }).key, shot(state, president).key);

  const waitingKeys = new Set(watchers(state, president).map((id) => shot(state, id).key));
  assert.equal(waitingKeys.size, 1);
});

test('shotFor: voters frame the government, everyone else watches the ballots land', () => {
  const { state, chancellorId } = nominateNext(newGame());
  const government = pair(presidentOf(state), chancellorId);
  for (const { id } of SEATS) {
    assert.deepEqual(framed(shot(state, id)), still(government, Z.pairMax), id);
  }
  assert.deepEqual(framed(shot(state, 'table')), still(WIDE, Z.wide));

  const afterA = play(state, { type: 'vote', actorId: 'a', vote: 'ja' });
  assert.deepEqual(framed(shot(afterA, 'a')), still(WIDE, Z.wide));
  assert.deepEqual(framed(shot(afterA, 'b')), still(government, Z.pairMax));
  assert.equal(shot(afterA, 'table').key, shot(state, 'table').key, 'a ballot never recuts');
});

test('shotFor: whoever holds the cards gets their own seat, the rest wait on them', () => {
  const { state: voting, chancellorId } = nominateNext(newGame());
  const discarding = voteAll(voting);
  const president = presidentOf(discarding);
  assert.deepEqual(framed(shot(discarding, president)), still(seat(president), Z.waiting));
  for (const id of watchers(discarding, president)) {
    assert.deepEqual(framed(shot(discarding, id)), waiting(seat(president)), id);
  }

  const enacting = play(discarding, { type: 'discard', actorId: president, index: 0 });
  assert.deepEqual(framed(shot(enacting, chancellorId)), still(seat(chancellorId), Z.waiting));
  for (const id of watchers(enacting, chancellorId)) {
    assert.deepEqual(framed(shot(enacting, id)), waiting(seat(chancellorId)), id);
  }
});

test('shotFor: the President answering a veto frames the Chancellor and themselves', () => {
  const { state: voting, chancellorId } = nominateNext(newGame());
  const elected = voteAll(voting);
  const president = presidentOf(elected);
  const enacting = play(elected, { type: 'discard', actorId: president, index: 0 });
  const unlocked = { ...enacting, board: { ...enacting.board, fascist: 5 } };
  const state = play(unlocked, { type: 'proposeVeto', actorId: chancellorId });
  assert.equal(state.turn.phase, 'vetoPending');

  assert.deepEqual(framed(shot(state, president)), still(pair(chancellorId, president), Z.pairMax));
  for (const id of watchers(state, president)) {
    assert.deepEqual(
      framed(shot(state, id)),
      waiting(pair(president, chancellorId), Z.pairMax),
      id,
    );
  }
});

test('shotFor: investigate and special election start wide, then close in on the pick', () => {
  for (const power of ['investigate', 'specialElection'] as const) {
    const state = executive(power);
    const president = presidentOf(state);
    const pick = other(president);
    assert.deepEqual(framed(shot(state, president)), still(WIDE, Z.wide), power);
    assert.deepEqual(
      framed(shot(state, president, { selected: pick })),
      still(seat(pick), Z.target),
      power,
    );
    for (const id of watchers(state, president)) {
      assert.deepEqual(framed(shot(state, id)), waiting(seat(president)), `${power} ${id}`);
    }
  }
});

test('shotFor: execution lights every shot crimson, for the President and the table alike', () => {
  const state = executive('execution');
  const president = presidentOf(state);
  const pick = other(president);
  assert.deepEqual(framed(shot(state, president)), still(WIDE, Z.wide, 'execution'));
  assert.deepEqual(
    framed(shot(state, president, { selected: pick })),
    still(seat(pick), Z.target, 'execution'),
  );
  for (const id of watchers(state, president)) {
    assert.deepEqual(framed(shot(state, id)), waiting(seat(president), Z.waiting, 'execution'), id);
  }
});

test('shotFor: peek goes to the deck for the President, a stray pick changes nothing', () => {
  const state = executive('peek');
  const president = presidentOf(state);
  const deck = still({ kind: 'deck' }, Z.deck);
  assert.deepEqual(framed(shot(state, president)), deck);
  assert.deepEqual(framed(shot(state, president, { selected: other(president) })), deck);
  for (const id of watchers(state, president)) {
    assert.deepEqual(framed(shot(state, id)), waiting(seat(president)), id);
  }
});

test('shotFor: an executive view with no power falls back to the President for everyone', () => {
  const state = executive('investigate');
  const president = presidentOf(state);
  for (const id of [president, ...watchers(state, president)]) {
    const game = { ...view(state, id), power: null };
    const viewer = id === 'table' ? null : id;
    const result = shotFor({ game, viewer, selected: other(president), moment: null });
    assert.deepEqual(framed(result), still(seat(president), Z.waiting), id);
  }
});

test('shotFor: open claims never move the camera off the next President', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const state = legislate(fresh, other(president));
  const next = presidentOf(state);
  assert.ok(view(state, president).actions.some((a) => a.type === 'claim'));
  assert.deepEqual(framed(shot(state, president)), waiting(seat(next)));
});

test('shotFor: game over cranes out for every seat and the table, picks ignored', () => {
  const state = newGame();
  for (const id of watchers(state)) {
    const game = { ...view(state, id), phase: 'gameOver' as const, actions: [] };
    const viewer = id === 'table' ? null : id;
    const result = shotFor({ game, viewer, selected: other(id), moment: null });
    assert.deepEqual(framed(result), still(CRANE, Z.crane), id);
  }
});

test('shotFor: a playing moment frames the stage from MOMENT_STAGE, the same for everyone', () => {
  const { state } = nominateNext(newGame());
  const after = voteAll(state, 'nein');
  const [vote] = momentsSince(view(after, 'table').log, view(state, 'table').log.length);
  assert.ok(vote?.kind === 'vote');
  const next = presidentOf(after);

  for (const id of watchers(after)) {
    const result = shot(after, id, { moment: vote, selected: other(next) });
    assert.deepEqual(framed(result), still(WIDE, Z.wide), id);
    assert.equal(result.fromMoment, true, id);
    assert.equal(result.key, shot(after, 'table', { moment: vote }).key, id);
  }
  assert.equal(shot(after, next).fromMoment, false);
  assert.deepEqual(shot(after, next).target, WIDE);
  assert.notEqual(shot(after, next, { moment: vote }).key, shot(after, next).key);
});

test('shotFor: the execution moment closes in on the dead, who then watch like the table', () => {
  const state = executive('execution');
  const president = presidentOf(state);
  const victim = state.players.find((p) => p.id !== president && p.role !== 'hitler')!.id;
  const after = play(state, { type: 'usePower', actorId: president, targetId: victim });
  assert.equal(after.turn.phase, 'nominating');
  assert.deepEqual(framed(shot(after, victim)), waiting(seat(presidentOf(after))));
  assert.equal(shot(after, victim).key, shot(after, 'table').key);

  const [execution] = momentsSince(view(after, 'table').log, view(state, 'table').log.length);
  assert.ok(execution?.kind === 'execution');
  assert.deepEqual(
    framed(shot(after, 'table', { moment: execution })),
    still(seat(victim), 1.4, 'execution'),
  );
  const win = { kind: 'win', at: 99, winner: 'liberal', reason: 'hitlerExecuted' } as const;
  assert.deepEqual(framed(shot(after, president, { moment: win })), still(CRANE, Z.crane));
  const enact = { kind: 'enact', at: 98, policy: 'liberal', chaos: false } as const;
  assert.deepEqual(framed(shot(after, president, { moment: enact })), still(WIDE, Z.wide));
});
