import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legalActions, type GameState, type PlayerView, type Policy } from '@secret-hitler/core';
import {
  benchLamp,
  deskOf,
  seatPick,
  showsTermLimit,
  type Ghost,
  type Picking,
} from '../../../../../features/game/utils/benches.ts';
import { targetIds, turnActions } from '../../../../../features/game/utils/view.ts';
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

/** An all-Fascist deck, so the fourth session hands the 5-seat President an execution. */
function fascistGame(): GameState {
  const state = newGame();
  const drawPile = state.board.drawPile.map((): Policy => 'fascist');
  return { ...state, board: { ...state.board, drawPile } };
}

/** Whoever must act takes their first move (Hitler is never nominated or shot), until `done`. */
function runUntil(start: GameState, done: (s: GameState) => boolean): GameState {
  let state = start;
  const hitler = state.players.find((p) => p.role === 'hitler')!.id;
  for (let step = 0; step < 300; step++) {
    if (done(state)) return state;
    const actions = state.players
      .flatMap((p) => legalActions(state, p.id))
      .filter((a) => a.type !== 'claim');
    const safe = actions.find(
      (a) =>
        (a.type === 'nominate' && a.chancellorId !== hitler) ||
        (a.type === 'usePower' && a.targetId !== hitler),
    );
    state = play(state, safe ?? actions[0]!);
  }
  assert.fail(`Gave up in ${state.turn.phase}`);
}

const lampsOf = (game: PlayerView, mountedAt: number) =>
  game.players.map((p) => benchLamp(game, p, mountedAt));

/** The President's pick while nominating, straight from their view. */
function nominating(selected: string | null = null) {
  const state = newGame();
  const president = presidentOf(state);
  const game = view(state, president);
  const picking: Picking = { targets: targetIds(turnActions(game)), selected };
  return { president, picking };
}

test('seatPick: nobody picking leaves every bench as it is', () => {
  const { president } = nominating();
  for (const { id } of SEATS) assert.equal(seatPick(id, president, null), 'off');
  assert.equal(seatPick('b', president, { targets: [], selected: null }), 'off');
});

test('seatPick: the President picking sees targets and dims the rest', () => {
  const { president, picking } = nominating();
  const [first] = picking.targets;
  assert.equal(seatPick(first!, president, picking), 'target');
  assert.equal(seatPick(first!, president, { ...picking, selected: first! }), 'selected');
  const others = SEATS.map((s) => s.id).filter(
    (id) => id !== president && !picking.targets.includes(id),
  );
  for (const id of others) assert.equal(seatPick(id, president, picking), 'dim');
});

test('benchLamp: while the table votes, a bench shows only that its player voted', () => {
  const voting = nominateNext(newGame()).state;
  const game = view(play(voting, { type: 'vote', actorId: 'a', vote: 'nein' }), 'c');
  const lamps = lampsOf(game, 0);
  assert.deepEqual(
    lamps.map((l) => l.lamp),
    ['voted', 'lit', 'lit', 'lit', 'lit'],
  );
  for (const lamp of lamps) assert.equal(lamp.division, null);
  assert.doesNotMatch(JSON.stringify(lamps), /ja|nein/);
});

test('benchLamp: the house divides at once, each bench lit with its own vote', () => {
  const voting = nominateNext(newGame()).state;
  const mountedAt = voting.log.length;
  const cast = SEATS.reduce(
    (s, { id }) => play(s, { type: 'vote', actorId: id, vote: 'ab'.includes(id) ? 'nein' : 'ja' }),
    voting,
  );
  const game = view(cast, 'c');
  const lamps = lampsOf(game, mountedAt);
  assert.deepEqual(
    lamps.map((l) => l.division?.vote),
    ['nein', 'nein', 'ja', 'ja', 'ja'],
  );
  assert.equal(new Set(lamps.map((l) => l.division?.key)).size, 1);
  assert.deepEqual(new Set(lamps.map((l) => l.lamp)), new Set(['lit']));
});

test('benchLamp: no division for a vote that ended before mount, nor during the next vote', () => {
  const failed = voteAll(nominateNext(newGame()).state, 'nein');
  const loaded = view(failed, 'c');
  for (const lamp of lampsOf(loaded, loaded.log.length)) assert.equal(lamp.division, null);
  const next = view(nominateNext(failed).state, 'c');
  for (const lamp of lampsOf(next, 0)) assert.equal(lamp.division, null);
});

test('benchLamp: an execution after mount drapes fresh; loaded later, the drape is just there', () => {
  const shot = runUntil(fascistGame(), (s) => s.log.some((e) => e.type === 'executed'));
  const at = shot.log.findIndex((e) => e.type === 'executed');
  const game = view(shot, 'a');
  const dead = game.players.find((p) => !p.alive)!;
  assert.deepEqual(benchLamp(game, dead, at), {
    lamp: 'out',
    division: null,
    house: null,
    drape: 'fresh',
  });
  assert.equal(benchLamp(game, dead, game.log.length).drape, 'still');
  for (const p of game.players.filter((p) => p.alive)) {
    assert.equal(benchLamp(game, p, at).drape, null);
  }
});

test('benchLamp: game over brings up the living benches, flaring only if it ends after mount', () => {
  const over = runUntil(fascistGame(), (s) => s.turn.phase === 'gameOver');
  const at = over.log.findIndex((e) => e.type === 'gameOver');
  const game = view(over, 'a');
  const alive = game.players.filter((p) => p.alive);
  assert.ok(alive.length < game.players.length);
  for (const p of alive) {
    assert.equal(benchLamp(game, p, at).house, 'flare');
    assert.equal(benchLamp(game, p, game.log.length).house, 'on');
  }
  for (const p of game.players.filter((p) => !p.alive)) {
    assert.equal(benchLamp(game, p, at).house, null);
    assert.equal(benchLamp(game, p, at).drape, 'still');
  }
});

const desksOf = (
  game: PlayerView,
  mountedAt = 0,
  ghost: Ghost | null = null,
  momentPlaying = false,
) => new Map(game.players.map((p) => [p.id, deskOf(game, p, ghost, mountedAt, momentPlaying)]));

test('deskOf: the President and the nominee carry their signs; a pick shows a ghost sign', () => {
  const start = newGame();
  const president = presidentOf(start);
  const { president: picker, picking } = nominating();
  const pick = picking.targets[0]!;
  const ghosted = desksOf(view(start, picker), 0, { id: pick, office: 'chancellor' });
  assert.deepEqual(ghosted.get(president)?.sign, {
    office: 'president',
    nominee: false,
    ghost: false,
  });
  assert.deepEqual(ghosted.get(pick)?.sign, { office: 'chancellor', nominee: false, ghost: true });
  const { state, chancellorId } = nominateNext(start);
  assert.deepEqual(desksOf(view(state, 'a')).get(chancellorId)?.sign, {
    office: 'chancellor',
    nominee: true,
    ghost: false,
  });
  const elected = desksOf(view(voteAll(state), 'a'));
  assert.equal(elected.get(chancellorId)?.sign?.nominee, false);
  const signs = [...elected.values()].filter((d) => d.sign).length;
  assert.equal(signs, 2);
});

test('deskOf: at game over no desk keeps an office sign, so the role tag takes its place', () => {
  const over = runUntil(fascistGame(), (s) => s.turn.phase === 'gameOver');
  for (const desk of desksOf(view(over, 'a')).values()) assert.equal(desk.sign, null);
});

test('deskOf: every voter holds up a face-down ballot on their own desk, yours too', () => {
  const voting = nominateNext(newGame()).state;
  const cast = play(play(voting, { type: 'vote', actorId: 'a', vote: 'nein' }), {
    type: 'vote',
    actorId: 'c',
    vote: 'ja',
  });
  for (const viewer of ['a', 'c', 'e']) {
    const desks = desksOf(view(cast, viewer));
    assert.deepEqual(desks.get('a')?.ballot, { vote: null, reveal: false }, viewer);
    assert.deepEqual(desks.get('c')?.ballot, { vote: null, reveal: false }, viewer);
    assert.equal(desks.get('b')?.ballot, null);
    assert.doesNotMatch(JSON.stringify([...desks.values()]), /ja|nein/);
  }
});

test('deskOf: the division turns ballots face up, held up only when the table watched', () => {
  const voting = nominateNext(newGame()).state;
  const mountedAt = voting.log.length;
  const game = view(voteAll(voting, 'nein'), 'b');
  // A failed vote opens the next nomination at once; its poster is the moment that holds them.
  for (const desk of desksOf(game, mountedAt, null, true).values()) {
    assert.deepEqual(desk.ballot, { vote: 'nein', reveal: true });
  }
  for (const desk of desksOf(game, game.log.length, null, true).values()) {
    assert.deepEqual(desk.ballot, { vote: 'nein', reveal: false });
  }
});

test('deskOf: counted ballots go down once the President is choosing and no moment is playing', () => {
  const voting = nominateNext(newGame()).state;
  const failed = view(voteAll(voting, 'nein'), 'b');
  assert.equal(failed.phase, 'nominating');
  for (const desk of desksOf(failed).values()) assert.equal(desk.ballot, null);

  const elected = view(voteAll(voting), 'b');
  assert.notEqual(elected.phase, 'nominating');
  for (const desk of desksOf(elected).values()) assert.equal(desk.ballot?.vote, 'ja');
});

test('deskOf: the box comes off the deck to the President, then on to the Chancellor', () => {
  const { state, chancellorId } = nominateNext(newGame());
  const elected = voteAll(state);
  const president = presidentOf(elected);
  const held = desksOf(view(elected, 'a'));
  assert.deepEqual(held.get(president)?.box, { cards: 3, from: 'deck' });
  assert.equal([...held.values()].filter((d) => d.box).length, 1);
  const passed = play(elected, { type: 'discard', actorId: president, index: 0 });
  const handed = desksOf(view(passed, 'a'));
  assert.deepEqual(handed.get(chancellorId)?.box, { cards: 2, from: president });
  assert.equal(handed.get(president)?.box, null);
});

test('deskOf: only your desk holds your role envelope; an executed bench is bare', () => {
  const shot = runUntil(fascistGame(), (s) => s.log.some((e) => e.type === 'executed'));
  const game = view(shot, 'a');
  const desks = desksOf(game);
  assert.deepEqual(
    [...desks].filter(([, d]) => d.envelope).map(([id]) => id),
    ['a'],
  );
  const dead = game.players.find((p) => !p.alive)!;
  const bare = { sign: null, ballot: null, box: null, dossier: false };
  assert.deepEqual({ ...desks.get(dead.id), envelope: false }, { ...bare, envelope: false });
});

test('showsTermLimit: the badge shows while nominating, never on the President’s bench', () => {
  const start = newGame();
  const president = presidentOf(start);
  const next = SEATS[(SEATS.findIndex((s) => s.id === president) + 1) % SEATS.length]!.id;
  const state = legislate(start, next);
  const game = view(state, 'a');
  assert.equal(game.phase, 'nominating');
  assert.equal(game.presidentId, next);
  const nominee = game.players.find((p) => p.id === next)!;
  assert.ok(nominee.termLimited, 'the last Chancellor is term-limited as President');
  assert.equal(showsTermLimit(game, nominee), false);
  assert.ok(game.players.every((p) => !showsTermLimit(game, p)));
});

test('seatPick: your own bench never dims while you pick', () => {
  const { president, picking } = nominating();
  assert.ok(!picking.targets.includes(president));
  assert.equal(seatPick(president, president, picking), 'off');
});
