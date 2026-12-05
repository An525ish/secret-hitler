import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameState, PlayerId } from '@secret-hitler/core';
import {
  tableCards,
  type CardSpot,
  type TableCard,
} from '../../../../../features/game/utils/tableCards.ts';
import { SEATS, newGame, play, presidentOf, view, voteAll } from '../../../../helpers/views.ts';

/** Every seat plus the table. Card backs are public, so all of them must see the same cards. */
const VIEWERS = [...SEATS.map((s) => s.id), 'table'];
const SLOTS = [0, 1, 2];

function cardsFor(state: GameState): TableCard[] {
  const all = VIEWERS.map((id) => tableCards(view(state, id)));
  for (const cards of all) assert.deepEqual(cards, all[0]);
  return all[0]!;
}

const keys = (cards: TableCard[]) => cards.map((c) => c.key);
const seat = (id: PlayerId, slot: number): CardSpot => ({ kind: 'seat', id, slot });
const chancellorOf = (state: GameState) => view(state, 'table').chancellorId!;

/** The President nominates their first legal Chancellor. */
function nominate(state: GameState): GameState {
  const president = presidentOf(state);
  const [chancellorId] = view(state, president).actions.flatMap((a) =>
    a.type === 'nominate' ? [a.chancellorId] : [],
  );
  return play(state, { type: 'nominate', actorId: president, chancellorId: chancellorId! });
}

const elect = (state: GameState) => voteAll(nominate(state));

function discard(state: GameState, actorId: PlayerId, index = 0): GameState {
  return play(state, { type: 'discard', actorId, index });
}

/** Keeps Fascist policies whenever the hand allows, so the third one unlocks the 5-seat peek. */
function reachPeek(): GameState {
  let state = newGame();
  for (let step = 0; step < 60; step++) {
    const { phase } = view(state, 'table');
    if (phase === 'executive') return state;
    if (phase === 'nominating') {
      state = elect(state);
      continue;
    }
    const holder = phase === 'legislativePresident' ? presidentOf(state) : chancellorOf(state);
    const liberal = view(state, holder).hand!.indexOf('liberal');
    state = discard(state, holder, Math.max(0, liberal));
  }
  assert.fail('The game never reached the peek');
}

test('tableCards: nothing on the table while nominating or voting', () => {
  const fresh = newGame();
  assert.deepEqual(cardsFor(fresh), []);
  assert.deepEqual(cardsFor(nominate(fresh)), []);
});

test('tableCards: the President holds three backs in a fan while discarding', () => {
  const state = elect(newGame());
  const president = presidentOf(state);
  assert.deepEqual(
    cardsFor(state),
    SLOTS.map((i) => ({ key: `s1-c${i}`, spot: seat(president, i) })),
  );
});

test('tableCards: after the discard, one back is on the discard pile and two are with the Chancellor', () => {
  const held = elect(newGame());
  const state = discard(held, presidentOf(held));
  const chancellor = chancellorOf(state);
  assert.deepEqual(cardsFor(state), [
    { key: 's1-c0', spot: { kind: 'discard' } },
    { key: 's1-c1', spot: seat(chancellor, 0) },
    { key: 's1-c2', spot: seat(chancellor, 1) },
  ]);
});

test('tableCards: keys hold for the whole session, so the same cards travel', () => {
  const held = elect(newGame());
  const passed = discard(held, presidentOf(held));
  assert.deepEqual(keys(cardsFor(passed)), keys(cardsFor(held)));
});

test('tableCards: a veto request leaves the cards where the Chancellor phase put them', () => {
  const held = elect(newGame());
  const game = view(discard(held, presidentOf(held)), 'table');
  assert.deepEqual(tableCards({ ...game, phase: 'vetoPending' }), tableCards(game));
});

test('tableCards: the cards leave the table once the Chancellor enacts', () => {
  const held = elect(newGame());
  const passed = discard(held, presidentOf(held));
  assert.deepEqual(cardsFor(discard(passed, chancellorOf(passed))), []);
});

test('tableCards: the next session gets fresh keys, and a failed vote does not start one', () => {
  const first = elect(newGame());
  const passed = discard(first, presidentOf(first));
  const enacted = discard(passed, chancellorOf(passed));
  const failed = voteAll(nominate(enacted), 'nein');
  assert.equal(view(failed, 'table').phase, 'nominating');
  const second = elect(failed);
  assert.deepEqual(keys(cardsFor(second)), ['s2-c0', 's2-c1', 's2-c2']);
  const before = new Set(keys(cardsFor(first)));
  assert.ok(keys(cardsFor(second)).every((k) => !before.has(k)));
});

test('tableCards: peek lifts three backs off the deck toward the President, only during the peek', () => {
  const state = reachPeek();
  const game = view(state, 'table');
  assert.equal(game.power, 'peek');
  const president = presidentOf(state);
  assert.deepEqual(
    cardsFor(state),
    SLOTS.map((i) => ({
      key: `p${game.log.length}-c${i}`,
      spot: { kind: 'deck', id: president, slot: i },
    })),
  );
  const done = play(state, { type: 'usePower', actorId: president, targetId: null });
  assert.deepEqual(cardsFor(done), []);
});

test('tableCards: other powers and game over put no cards on the table', () => {
  const game = view(reachPeek(), 'table');
  for (const power of ['investigate', 'specialElection', 'execution'] as const) {
    assert.deepEqual(tableCards({ ...game, power }), [], power);
  }
  assert.deepEqual(tableCards({ ...game, power: null }), []);
  assert.deepEqual(tableCards({ ...game, phase: 'gameOver', power: null }), []);
});

type KeysOf<T> = T extends unknown ? keyof T : never;
/** Fails to compile if a card or spot ever gains a `policy` field. */
const backsOnly: 'policy' extends KeysOf<TableCard | CardSpot> ? false : true = true;

test('tableCards: backs only, no policy anywhere', () => {
  assert.equal(backsOnly, true);
  const held = elect(newGame());
  const states = [held, discard(held, presidentOf(held)), reachPeek()];
  const cards = states.flatMap(cardsFor);
  assert.equal(cards.length, 9);
  for (const card of cards) {
    assert.deepEqual(Object.keys(card).sort(), ['key', 'spot']);
    for (const key of Object.keys(card.spot)) assert.ok(['id', 'kind', 'slot'].includes(key), key);
    assert.doesNotMatch(JSON.stringify(card), /policy|liberal|fascist/i);
  }
});
