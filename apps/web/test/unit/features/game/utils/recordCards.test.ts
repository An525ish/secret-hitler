import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GameState } from '@secret-hitler/core';
import { playerRecord } from '../../../../../features/game/utils/playerRecord.ts';
import {
  recordCards,
  recordHeader,
  type RecordCard,
  type RecordLine,
} from '../../../../../features/game/utils/recordCards.ts';
import {
  entries,
  limitedPresident,
  sevenSeatGame,
  story,
  termLimitedIn,
} from '../../../../helpers/records.ts';
import { presidentOf, view } from '../../../../helpers/views.ts';

const name = (id: string) => id.toUpperCase();
const cards = (state: GameState, id: string, viewer = id): RecordCard[] => {
  const game = view(state, viewer);
  return recordCards(game, playerRecord(game, id));
};
const header = (state: GameState, id: string, viewer = id) => {
  const game = view(state, viewer);
  return recordHeader(game, playerRecord(game, id));
};
/** Every line on a card, in the order the sheet draws them. */
const lines = (card: RecordCard): string[] =>
  [
    card.office?.nomination,
    card.office?.result,
    card.office?.outcome,
    card.vote?.line,
    card.claim?.line,
    ...card.powers.map((p) => p.line),
  ].flatMap((l) => (l ? [l.text] : []));
const texts = (state: GameState, id: string) => cards(state, id).flatMap(lines);
const lit = (line: RecordLine | null | undefined) =>
  line?.parts.filter((p) => p.name).map((p) => p.text);

const { midGame, fullGame } = sevenSeatGame();

test('recordCards: a President’s round, then a slim line for a vote on someone else', () => {
  const { president, chancellor, policy, next, nominee, states } = story();
  const [second, first] = cards(states.failed, president);
  const enacted = policy === 'liberal' ? 'Liberal' : 'Fascist';

  assert.equal(second?.round, 2);
  assert.equal(second?.slim, true);
  assert.deepEqual(lines(second!), [`Voted Nein on ${name(next)} and ${name(nominee)}`]);
  assert.deepEqual(lit(second?.vote?.line), [name(next), name(nominee)]);

  assert.equal(first?.slim, false);
  assert.deepEqual(lines(first!), [
    `Nominated ${name(chancellor)}`,
    'Elected 5 to 0',
    `Enacted a ${enacted} policy`,
    'Voted Ja!',
    'Claimed 1 Liberal and 2 Fascist as President',
  ]);
  assert.deepEqual(first?.claim?.hand, ['liberal', 'fascist', 'fascist']);
  assert.equal(first?.office?.enacted, policy);
  assert.deepEqual(first?.office?.tally, { ja: 5, nein: 0 });
});

test('recordCards: the Chancellor is nominated by the President, and names are lit', () => {
  const { president, chancellor, states } = story();
  const first = cards(states.failed, chancellor).at(-1);
  assert.equal(first?.office?.nomination.text, `Nominated by ${name(president)}`);
  assert.deepEqual(lit(first?.office?.nomination), [name(president)]);
  assert.equal(first?.claim?.line.text, 'Claimed 2 Fascist as Chancellor');
  assert.deepEqual(first?.claim?.hand, ['fascist', 'fascist']);
});

test('recordCards: a rejected government, a vote still open, a sitting one', () => {
  const { president, chancellor, next, nominee, states } = story();
  assert.deepEqual(texts(states.failed, next).slice(0, 2), [
    `Nominated ${name(nominee)}`,
    'Rejected 0 to 5',
  ]);
  assert.equal(cards(states.failed, nominee)[0]?.office?.outcome, null);
  assert.deepEqual(texts(states.halfVoted, next).slice(0, 2), [
    `Nominated ${name(nominee)}`,
    'Voting now',
  ]);
  assert.equal(cards(states.halfVoted, next)[0]?.office?.tally, null);
  assert.deepEqual(texts(states.elected, chancellor), [
    `Nominated by ${name(president)}`,
    'Elected 5 to 0',
    'In session',
    'Voted Ja!',
  ]);
});

test('recordCards: powers used and suffered name both players', () => {
  const [investigated] = entries(fullGame, 'investigated');
  const [special] = entries(fullGame, 'specialElection');
  const [executed] = entries(fullGame, 'executed');
  assert.ok(investigated && special && executed);
  const has = (id: string, text: string) => texts(fullGame, id).includes(text);
  assert.ok(has(investigated.presidentId, `Investigated ${name(investigated.targetId)}`));
  assert.ok(has(investigated.targetId, `Investigated by ${name(investigated.presidentId)}`));
  assert.ok(has(special.presidentId, `Made ${name(special.targetId)} the next President`));
  assert.ok(has(special.targetId, `Made President by ${name(special.presidentId)}`));
  assert.ok(has(executed.presidentId, `Executed ${name(executed.targetId)}`));
  assert.ok(has(executed.targetId, `Executed by ${name(executed.presidentId)}`));
  const power = cards(fullGame, investigated.presidentId).find((c) => c.powers.length > 0);
  assert.equal(power?.slim, false);
});

test('recordCards: an accepted veto reads as vetoed, with no policy', () => {
  const vetoes = entries(fullGame, 'vetoResolved').filter((e) => e.accepted);
  assert.ok(vetoes.length > 0);
  for (const { presidentId } of vetoes) {
    const vetoed = cards(fullGame, presidentId).find((c) => c.office?.vetoed);
    assert.equal(vetoed?.office?.outcome?.text, 'Vetoed both policies');
    assert.equal(vetoed?.office?.enacted, null);
  }
});

test('recordHeader: office, term limit and totals', () => {
  const { president, chancellor, nominee, policy, states } = story();
  const sitting = header(states.elected, chancellor, 'a');
  assert.equal(sitting.name, name(chancellor));
  assert.equal(sitting.office, 'chancellor');
  assert.equal(header(states.halfVoted, nominee, 'a').office, 'nominee');

  const later = header(states.failed, president);
  assert.equal(header(states.claimed, chancellor).termLimited, false, 'sits as President now');
  const limited = limitedPresident();
  const [other] = termLimitedIn(limited).filter((id) => id !== presidentOf(limited));
  assert.ok(other);
  assert.equal(header(limited, other).termLimited, true);
  assert.deepEqual(later.summary, {
    elected: { president: 1, chancellor: 0 },
    enacted: { liberal: policy === 'liberal' ? 1 : 0, fascist: policy === 'fascist' ? 1 : 0 },
    voted: { ja: 1, nein: 1 },
  });
});

test('recordHeader: executed and investigated by name; the role only at game over', () => {
  const [investigated] = entries(fullGame, 'investigated');
  const [executed] = entries(fullGame, 'executed');
  assert.ok(investigated && executed);
  const dead = header(fullGame, executed.targetId, 'a');
  assert.equal(dead.executed?.text, `Executed by ${name(executed.presidentId)}`);
  assert.deepEqual(lit(dead.executed), [name(executed.presidentId)]);
  assert.equal(
    header(fullGame, investigated.targetId, 'a').investigated?.text,
    `Investigated by ${name(investigated.presidentId)}`,
  );
  for (const { id, role } of fullGame.players) assert.equal(header(fullGame, id, 'a').role, role);
  for (const { id } of midGame.players) assert.equal(header(midGame, id, 'a').role, null);
});

test('recordCards: every viewer reads the same sheet', () => {
  const { states } = story();
  for (const state of [...Object.values(states), fullGame]) {
    for (const { id } of state.players) {
      const seen = state.players.map(({ id: viewer }) => ({
        cards: cards(state, id, viewer),
        header: header(state, id, viewer),
      }));
      for (const each of seen) assert.deepEqual(each, seen[0], `${id} in ${state.turn.phase}`);
    }
  }
});
