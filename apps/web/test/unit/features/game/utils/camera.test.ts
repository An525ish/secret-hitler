import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameState, Power } from '@secret-hitler/core';
import {
  BALLOT_SPAN,
  CARD_SPAN,
  CLOSEUP_COVER,
  DRIFT,
  SHORT_BOX,
  TRAY_FRAME,
  TRAY_LINE,
  Z,
  coverFor,
  shotFor,
  type Grade,
  type Shot,
  type ShotInput,
  type ShotTarget,
} from '../../../../../features/game/utils/camera.ts';
import { MOMENT_STAGE, momentsSince } from '../../../../../features/game/utils/moments.ts';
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

const shot = (state: GameState, viewer: string, moment: ShotInput['moment'] = null): Shot =>
  shotFor({ game: view(state, viewer), viewer, moment });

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
/** A bystander's shot: the whole chamber, drifting toward `target`. */
const waiting = (target: ShotTarget, grade: Grade = 'none') => ({
  ...still(target, Z.wide, grade),
  drift: true,
});

const other = (id: string) => SEATS.find((s) => s.id !== id)!.id;

/** Every seat except `skip`. */
const watchers = (state: GameState, ...skip: string[]) =>
  state.players.map((p) => p.id).filter((id) => !skip.includes(id));

/** A real engine state in the executive phase, so the view's actions come from `legalActions`. */
function executive(power: Power, state = newGame(), presidentId = presidentOf(state)): GameState {
  const chancellorId = other(presidentId);
  return { ...state, turn: { phase: 'executive', presidentId, chancellorId, power } };
}

test('Z, DRIFT and coverFor: the zoom ladder, the drift, the cover per tier and close-up', () => {
  assert.deepEqual(Z, {
    fit: 0.3,
    crane: 0.94,
    wide: 1.3,
    seat: 1.25,
    deck: 1.4,
    pairMax: 1.4,
    max: 1.6,
  });
  assert.equal(DRIFT, 0.04);
  assert.deepEqual(CLOSEUP_COVER, {
    compact: { turn: 0.5, vote: 0.4, claims: 0.3, gameOver: 0.55, replay: 0.38 },
    medium: { turn: 0.42, vote: 0.42, claims: 0.24, gameOver: 0.55, replay: 0.36 },
    wide: { turn: 0.38, vote: 0.38, claims: 0.22, gameOver: 0.5, replay: 0.32 },
  });
  for (const tier of ['compact', 'medium', 'wide'] as const) {
    const cover = CLOSEUP_COVER[tier];
    assert.equal(coverFor(null, tier, 'nominating'), 0, tier);
    assert.equal(coverFor('claims', tier, 'nominating'), cover.claims, tier);
    assert.equal(coverFor('vote', tier, 'voting'), cover.vote, tier);
    for (const kind of ['investigation', 'discard', 'enact', 'veto', 'peek'] as const) {
      assert.equal(coverFor(kind, tier, 'voting'), cover.turn, `${tier} ${kind}`);
    }
    for (const kind of [null, 'gameOver', 'investigation', 'claims'] as const) {
      assert.equal(coverFor(kind, tier, 'gameOver'), cover.replay, `${tier} ${kind}`);
    }
  }
});

test('coverFor: every tray is its content on every tier, never past its share', () => {
  // Boxes of 320, 375, Pixel 7, 1280, 1440 and 915 × 412, the ballot and card px they had before.
  const boxes = [
    [444, 'compact', 106, 119],
    [539, 'compact', 129, 145],
    [711, 'compact', 140, 166],
    [645, 'wide', 156, 168],
    [745, 'wide', 191, 168],
    [240, 'medium', 77, 78],
  ] as const;
  const kinds = ['vote', 'discard', 'enact', 'peek', 'veto', 'investigation', 'claims'] as const;
  for (const [h, tier, ballotWas, cardWas] of boxes) {
    const short = h < SHORT_BOX;
    const tray = (kind: (typeof kinds)[number]) => coverFor(kind, tier, 'voting', h) * h;
    const { gameOver, vote, turn } = CLOSEUP_COVER[tier];
    const cap = (k: string) => (short ? gameOver : k === 'vote' ? vote : turn) * h;
    for (const k of kinds) assert.ok(tray(k) <= cap(k), `${h} ${k}: ${tray(k)} px`);
    const named = tier === 'compact' || short ? 0 : TRAY_LINE;
    const ballot = (tray('vote') - TRAY_FRAME - named) / BALLOT_SPAN;
    const card = (tray('discard') - TRAY_FRAME - (short ? 0 : TRAY_LINE)) / CARD_SPAN;
    assert.ok(ballot >= ballotWas && card >= cardWas, `${h}: ballot ${ballot}, card ${card}`);
    assert.ok((tray('veto') - TRAY_FRAME - 20) * (5 / 7) >= (short ? 45 : 71), `${h}: veto`);
    assert.ok(short || (tray('peek') - TRAY_FRAME - TRAY_LINE) / CARD_SPAN >= 112, `${h}: peek`);
    assert.ok(short || tray('claims') >= 152, `${h}: claims`);
    const hand = TRAY_FRAME + TRAY_LINE + CARD_SPAN * 168;
    assert.ok(tier !== 'wide' || Math.abs(tray('discard') - hand) < 1e-9, `${h}: wide hand`);
  }
  assert.equal(coverFor('vote', 'medium', 'voting', 240), CLOSEUP_COVER.medium.gameOver, '915');
});

test('coverFor at game over: the replay gets its share, the whole box on a short one, its title row when hidden', () => {
  // Pixel 7, an iPad on its side, 1440 × 900, 1280 × 720, a phone on its side.
  const boxes = [
    [711, 'compact'],
    [596, 'medium'],
    [744, 'wide'],
    [564, 'wide'],
    [218, 'medium'],
  ] as const;
  for (const [h, tier] of boxes) {
    const open = coverFor('gameOver', tier, 'gameOver', h) * h;
    const hidden = coverFor('gameOver', tier, 'gameOver', h, true) * h;
    if (h < SHORT_BOX) {
      assert.equal(open, h, `${h}: a short box gives the replay all of it`);
    } else {
      assert.ok(
        Math.abs(open - CLOSEUP_COVER[tier].replay * h) < 1e-9,
        `${h}: its share, so every bench and role sign stays whole above it`,
      );
    }
    assert.ok(Math.abs(hidden - TRAY_FRAME) < 1e-9, `${h}: hidden, only the title row`);
  }
  assert.equal(coverFor('gameOver', 'compact', 'gameOver', 0, true), CLOSEUP_COVER.compact.replay);
});

test('shotFor: the President nominates from the wide shot; the rest wait on them', () => {
  const state = newGame();
  const president = presidentOf(state);
  assert.deepEqual(framed(shot(state, president)), still(WIDE, Z.wide));
  for (const id of watchers(state, president)) {
    assert.deepEqual(framed(shot(state, id)), waiting(seat(president)), id);
  }
});

test('shotFor: keys name the phase, the log length and the target, and repeat', () => {
  const state = newGame();
  const president = presidentOf(state);
  const { length } = view(state, president).log;
  assert.equal(shot(state, president).key, `nominating:${length}:wide`);
  assert.equal(shot(state, president).key, shot(state, president).key);
  const waitingKeys = new Set(watchers(state, president).map((id) => shot(state, id).key));
  assert.equal(waitingKeys.size, 1);
});

test('shotFor: keep holds your bench, then whoever the table waits on, once each', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const bystander = other(president);
  assert.deepEqual(shot(fresh, bystander).keep, [bystander, president]);
  assert.deepEqual(shot(fresh, president).keep, [president]);

  const { state: voting, chancellorId } = nominateNext(fresh);
  const voter = watchers(voting, president, chancellorId)[0]!;
  assert.deepEqual(shot(voting, voter).keep, [voter, president, chancellorId]);
  assert.deepEqual(shot(voting, chancellorId).keep, [chancellorId, president]);

  const after = voteAll(voting, 'nein');
  const [vote] = momentsSince(view(after, voter).log, view(voting, voter).log.length);
  assert.ok(vote);
  const next = presidentOf(after);
  assert.deepEqual(shot(after, voter, vote).keep, [...new Set([voter, next])]);
});

test('shotFor: voters frame the government, everyone else watches the ballots land', () => {
  const { state, chancellorId } = nominateNext(newGame());
  const government = pair(presidentOf(state), chancellorId);
  for (const { id } of SEATS) {
    assert.deepEqual(framed(shot(state, id)), still(government, Z.pairMax), id);
  }

  const afterA = play(state, { type: 'vote', actorId: 'a', vote: 'ja' });
  assert.deepEqual(framed(shot(afterA, 'a')), still(WIDE, Z.wide));
  assert.deepEqual(framed(shot(afterA, 'b')), still(government, Z.pairMax));
});

test('shotFor: whoever holds the cards gets their own seat, the rest wait on them', () => {
  const { state: voting, chancellorId } = nominateNext(newGame());
  const discarding = voteAll(voting);
  const president = presidentOf(discarding);
  assert.deepEqual(framed(shot(discarding, president)), still(seat(president), Z.seat));
  for (const id of watchers(discarding, president)) {
    assert.deepEqual(framed(shot(discarding, id)), waiting(seat(president)), id);
  }

  const enacting = play(discarding, { type: 'discard', actorId: president, index: 0 });
  assert.deepEqual(framed(shot(enacting, chancellorId)), still(seat(chancellorId), Z.seat));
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
    assert.deepEqual(framed(shot(state, id)), waiting(pair(president, chancellorId)), id);
  }
});

test('shotFor: investigate and special election keep every target in the wide shot', () => {
  for (const power of ['investigate', 'specialElection'] as const) {
    const state = executive(power);
    const president = presidentOf(state);
    assert.deepEqual(framed(shot(state, president)), still(WIDE, Z.wide), power);
    for (const id of watchers(state, president)) {
      assert.deepEqual(framed(shot(state, id)), waiting(seat(president)), `${power} ${id}`);
    }
  }
});

test('shotFor: execution lights every shot crimson for everyone', () => {
  const state = executive('execution');
  const president = presidentOf(state);
  assert.deepEqual(framed(shot(state, president)), still(WIDE, Z.wide, 'execution'));
  for (const id of watchers(state, president)) {
    assert.deepEqual(framed(shot(state, id)), waiting(seat(president), 'execution'), id);
  }
});

test('shotFor: peek goes to the deck for the President, the rest wait on them', () => {
  const state = executive('peek');
  const president = presidentOf(state);
  assert.deepEqual(framed(shot(state, president)), still({ kind: 'deck' }, Z.deck));
  for (const id of watchers(state, president)) {
    assert.deepEqual(framed(shot(state, id)), waiting(seat(president)), id);
  }
});

test('shotFor: an executive view with no power falls back to the President for everyone', () => {
  const state = executive('investigate');
  const president = presidentOf(state);
  for (const id of [president, ...watchers(state, president)]) {
    const game = { ...view(state, id), power: null };
    const result = shotFor({ game, viewer: id, moment: null });
    assert.deepEqual(framed(result), still(seat(president), Z.seat), id);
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

test('shotFor: a claim landing keeps the shot key, so a waiting drift never restarts', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const state = legislate(fresh, other(president));
  const claimed = play(state, { type: 'claim', actorId: president, liberals: 1 });
  for (const id of watchers(state, presidentOf(state))) {
    assert.equal(shot(claimed, id).key, shot(state, id).key, id);
  }
});

test('shotFor: game over frames the whole room, rostrum included, for every seat', () => {
  const state = newGame();
  for (const id of watchers(state)) {
    const game = { ...view(state, id), phase: 'gameOver' as const, actions: [] };
    const result = shotFor({ game, viewer: id, moment: null });
    assert.deepEqual(framed(result), still(WIDE, Z.wide), id);
  }
});

test('shotFor: a playing moment frames the stage from MOMENT_STAGE, the same for everyone', () => {
  const { state } = nominateNext(newGame());
  const after = voteAll(state, 'nein');
  const bystander = SEATS[0]!.id;
  const [vote] = momentsSince(view(after, bystander).log, view(state, bystander).log.length);
  assert.ok(vote?.kind === 'vote');
  const next = presidentOf(after);

  for (const id of watchers(after)) {
    const result = shot(after, id, vote);
    assert.deepEqual(framed(result), still(WIDE, MOMENT_STAGE.vote.zoom), id);
    assert.equal(result.fromMoment, true, id);
  }
  assert.equal(shot(after, next).fromMoment, false);
  assert.deepEqual(shot(after, next).target, WIDE);
  assert.notEqual(shot(after, next, vote).key, shot(after, next).key);
});

test('shotFor: the execution moment closes in on the dead, who then watch like any bystander', () => {
  const state = executive('execution');
  const president = presidentOf(state);
  const victim = state.players.find((p) => p.id !== president && p.role !== 'hitler')!.id;
  const after = play(state, { type: 'usePower', actorId: president, targetId: victim });
  assert.equal(after.turn.phase, 'nominating');
  assert.deepEqual(framed(shot(after, victim)), waiting(seat(presidentOf(after))));

  const [execution] = momentsSince(view(after, victim).log, view(state, victim).log.length);
  assert.ok(execution?.kind === 'execution');
  assert.deepEqual(framed(shot(after, victim, execution)), still(seat(victim), 1.4, 'execution'));
  const win = { kind: 'win', at: 99, winner: 'liberal', reason: 'hitlerExecuted' } as const;
  assert.deepEqual(framed(shot(after, president, win)), still(CRANE, Z.crane));
  const enact = { kind: 'enact', at: 98, policy: 'liberal', chaos: false } as const;
  assert.deepEqual(framed(shot(after, president, enact)), still(WIDE, MOMENT_STAGE.enact.zoom));
});
