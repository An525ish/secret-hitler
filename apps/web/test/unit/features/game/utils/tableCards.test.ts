import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameState, PlayerId } from '@secret-hitler/core';
import {
  dispatchBox,
  tableCards,
  type DispatchBox,
  type TableCard,
} from '../../../../../features/game/utils/tableCards.ts';
import { SEATS, newGame, play, presidentOf, view, voteAll } from '../../../../helpers/views.ts';

/** Card backs and the box are public, so all seated players must see the same ones. */
const VIEWERS = SEATS.map((s) => s.id);
const SLOTS = [0, 1, 2];

function same<T>(of: (game: ReturnType<typeof view>) => T, state: GameState): T {
  const all = VIEWERS.map((id) => of(view(state, id)));
  for (const each of all) assert.deepEqual(each, all[0]);
  return all[0]!;
}

const cardsFor = (state: GameState): TableCard[] => same(tableCards, state);
const boxFor = (state: GameState): DispatchBox | null => same(dispatchBox, state);
const keys = (cards: TableCard[]) => cards.map((c) => c.key);
const chancellorOf = (state: GameState) => view(state, 'a').chancellorId!;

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
    const { phase } = view(state, 'a');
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
  assert.equal(boxFor(fresh), null);
  assert.equal(boxFor(nominate(fresh)), null);
});

test('dispatchBox: the sealed box holds three cards in front of the President, no loose backs', () => {
  const state = elect(newGame());
  assert.deepEqual(boxFor(state), { key: 's1-box', id: presidentOf(state), cards: 3 });
  assert.deepEqual(cardsFor(state), []);
});

test('dispatchBox: after the discard the box goes to the Chancellor and one back leaves for the pile', () => {
  const held = elect(newGame());
  const president = presidentOf(held);
  const state = discard(held, president);
  assert.deepEqual(boxFor(state), { key: 's1-box', id: chancellorOf(state), cards: 2 });
  assert.deepEqual(cardsFor(state), [{ key: 's1-c0', spot: { kind: 'discard', from: president } }]);
});

test('dispatchBox: a veto request leaves the box and the discard where they were', () => {
  const held = elect(newGame());
  const game = view(discard(held, presidentOf(held)), 'a');
  const veto = { ...game, phase: 'vetoPending' as const };
  assert.deepEqual(dispatchBox(veto), dispatchBox(game));
  assert.deepEqual(tableCards(veto), tableCards(game));
});

test('dispatchBox: box and discard leave the table once the Chancellor enacts', () => {
  const held = elect(newGame());
  const passed = discard(held, presidentOf(held));
  const enacted = discard(passed, chancellorOf(passed));
  assert.deepEqual(cardsFor(enacted), []);
  assert.equal(boxFor(enacted), null);
});

test('dispatchBox: the next session gets fresh keys, and a failed vote does not start one', () => {
  const first = elect(newGame());
  const passed = discard(first, presidentOf(first));
  const enacted = discard(passed, chancellorOf(passed));
  const failed = voteAll(nominate(enacted), 'nein');
  assert.equal(view(failed, 'a').phase, 'nominating');
  const second = elect(failed);
  assert.equal(boxFor(second)?.key, 's2-box');
  const discarded = discard(second, presidentOf(second));
  assert.deepEqual(keys(cardsFor(discarded)), ['s2-c0']);
});

test('tableCards: peek lifts three backs off the deck toward the President, only during the peek', () => {
  const state = reachPeek();
  const game = view(state, 'a');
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
  const game = view(reachPeek(), 'a');
  for (const power of ['investigate', 'specialElection', 'execution'] as const) {
    assert.deepEqual(tableCards({ ...game, power }), [], power);
  }
  assert.deepEqual(tableCards({ ...game, power: null }), []);
  assert.deepEqual(tableCards({ ...game, phase: 'gameOver', power: null }), []);
});

type KeysOf<T> = T extends unknown ? keyof T : never;
/** Fails to compile if a card, spot or box ever gains a `policy` field. */
const backsOnly: 'policy' extends KeysOf<TableCard | TableCard['spot'] | DispatchBox>
  ? false
  : true = true;

test('tableCards: backs only, no policy anywhere', () => {
  assert.equal(backsOnly, true);
  const held = elect(newGame());
  const states = [held, discard(held, presidentOf(held)), reachPeek()];
  const cards = states.flatMap(cardsFor);
  assert.equal(cards.length, 4);
  for (const card of cards) {
    assert.deepEqual(Object.keys(card).sort(), ['key', 'spot']);
    for (const key of Object.keys(card.spot)) {
      assert.ok(['from', 'id', 'kind', 'slot'].includes(key), key);
    }
    assert.doesNotMatch(JSON.stringify(card), /policy|liberal|fascist/i);
  }
  const boxes = states.map(boxFor).filter((b) => b !== null);
  assert.equal(boxes.length, 2);
  for (const box of boxes) {
    assert.deepEqual(Object.keys(box).sort(), ['cards', 'id', 'key']);
    assert.doesNotMatch(JSON.stringify(box), /policy|liberal|fascist/i);
  }
});
