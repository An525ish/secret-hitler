import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  legalActions,
  type GameActionPayload,
  type GameState,
  type Power,
} from '@secret-hitler/core';
import {
  HOLD_MS,
  primaryFor,
  waitingLine,
  type HoldKind,
  type Primary,
  type TurnPick,
} from '../../../../../features/game/utils/primary.ts';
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

const HOST = 'a';

/** Seats a, b, c… are named A, B, C… by the views helper. */
const NAME = (id: string) => id.toUpperCase();

const primary = (state: GameState, viewer: string, pick: TurnPick = null) =>
  primaryFor({ game: view(state, viewer), hostId: HOST, pick });

const waiting = (state: GameState, viewer: string) =>
  waitingLine({ game: view(state, viewer), hostId: HOST });

const commit = (label: string, payload: GameActionPayload): Primary => ({
  label,
  hold: 'commit',
  variant: 'primary',
  disabled: false,
  intent: { kind: 'act', payload },
});

const hint = (
  label: string,
  hold: HoldKind = 'commit',
  variant: Primary['variant'] = 'primary',
): Primary => ({ label, hold, variant, disabled: true, intent: null });

/** Every seat except the listed ones, and the table, has nothing to commit. */
function assertIdle(state: GameState, ...busy: string[]) {
  for (const id of [...state.players.map((p) => p.id), 'table']) {
    if (!busy.includes(id)) assert.equal(primary(state, id), null, id);
  }
}

/** A real engine state in the executive phase, so the view's actions come from `legalActions`. */
function executive(power: Power, state = newGame()): GameState {
  const presidentId = presidentOf(state);
  const chancellorId = SEATS.find((s) => s.id !== presidentId)!.id;
  return { ...state, turn: { phase: 'executive', presidentId, chancellorId, power } };
}

test('HOLD_MS: commits hold 700 ms, execution 1500 ms', () => {
  assert.deepEqual(HOLD_MS, { commit: 700, grave: 1500 });
});

test('primaryFor: the President picks a legal nominee, then holds to nominate', () => {
  const state = newGame();
  const president = presidentOf(state);
  const chancellorId = SEATS.find((s) => s.id !== president)!.id;
  assert.deepEqual(primary(state, president), hint('Tap a player'));
  assert.deepEqual(primary(state, president, president), hint('Tap a player'));
  assert.deepEqual(
    primary(state, president, chancellorId),
    commit(`Nominate ${NAME(chancellorId)}`, { type: 'nominate', chancellorId }),
  );
  assertIdle(state, president);
});

test('primaryFor: every living voter picks a ballot, then holds to vote', () => {
  const { state } = nominateNext(newGame());
  for (const { id } of SEATS) {
    assert.deepEqual(primary(state, id), hint('Tap a ballot'), id);
    assert.deepEqual(
      primary(state, id, 'ja'),
      commit('Vote Ja!', { type: 'vote', vote: 'ja' }),
      id,
    );
    assert.deepEqual(
      primary(state, id, 'nein'),
      commit('Vote Nein', { type: 'vote', vote: 'nein' }),
      id,
    );
  }
  assert.deepEqual(primary(state, 'a', 'b'), hint('Tap a ballot'));
  assert.deepEqual(primary(state, 'a', 0), hint('Tap a ballot'));
  assert.equal(primary(state, 'table', 'ja'), null);

  const afterA = play(state, { type: 'vote', actorId: 'a', vote: 'ja' });
  assert.equal(primary(afterA, 'a', 'ja'), null);
});

test('primaryFor: the President picks a card to discard and sends its index', () => {
  const { state: voting } = nominateNext(newGame());
  const state = voteAll(voting);
  const president = presidentOf(state);
  assert.equal(view(state, president).hand?.length, 3);
  assert.deepEqual(primary(state, president), hint('Pick a policy to discard'));
  assert.deepEqual(
    primary(state, president, 1),
    commit('Discard policy 2', { type: 'discard', index: 1 }),
  );
  for (const stale of [-1, 3, 0.5, 'ja']) {
    assert.deepEqual(
      primary(state, president, stale),
      hint('Pick a policy to discard'),
      `${stale}`,
    );
  }
  assertIdle(state, president);
});

test('primaryFor: the Chancellor picks the card to enact, so the other index is discarded', () => {
  const { state: voting, chancellorId } = nominateNext(newGame());
  const elected = voteAll(voting);
  const state = play(elected, { type: 'discard', actorId: presidentOf(elected), index: 0 });
  assert.equal(view(state, chancellorId).hand?.length, 2);
  assert.deepEqual(primary(state, chancellorId), hint('Pick a policy to enact'));
  assert.deepEqual(
    primary(state, chancellorId, 0),
    commit('Enact policy 1', { type: 'discard', index: 1 }),
  );
  assert.deepEqual(
    primary(state, chancellorId, 1),
    commit('Enact policy 2', { type: 'discard', index: 0 }),
  );
  assert.deepEqual(primary(state, chancellorId, 2), hint('Pick a policy to enact'));
  assertIdle(state, chancellorId);
});

test('primaryFor: the President holds to refuse a veto, the Chancellor holding cards waits', () => {
  const { state: voting, chancellorId } = nominateNext(newGame());
  const elected = voteAll(voting);
  const president = presidentOf(elected);
  const enacting = play(elected, { type: 'discard', actorId: president, index: 0 });
  const unlocked = { ...enacting, board: { ...enacting.board, fascist: 5 } };
  const state = play(unlocked, { type: 'proposeVeto', actorId: chancellorId });
  assert.equal(state.turn.phase, 'vetoPending');
  assert.ok(view(state, chancellorId).hand);
  assert.deepEqual(
    primary(state, president),
    commit('Refuse veto', { type: 'respondVeto', accept: false }),
  );
  assertIdle(state, president);
});

test('primaryFor: investigate and special election hold to commit on a legal target', () => {
  const label = {
    investigate: (name: string) => `Investigate ${name}`,
    specialElection: (name: string) => `Make ${name} President`,
  };
  for (const power of ['investigate', 'specialElection'] as const) {
    const state = executive(power);
    const president = presidentOf(state);
    const targetId = SEATS.find((s) => s.id !== president)!.id;
    assert.deepEqual(primary(state, president), hint('Tap a player'), power);
    assert.deepEqual(primary(state, president, president), hint('Tap a player'), power);
    assert.deepEqual(
      primary(state, president, targetId),
      commit(label[power](NAME(targetId)), { type: 'usePower', targetId }),
      power,
    );
    assertIdle(state, president);
  }
});

test('primaryFor: execution is a grave hold in the danger style, picked or not', () => {
  const state = executive('execution');
  const president = presidentOf(state);
  const targetId = SEATS.find((s) => s.id !== president)!.id;
  assert.deepEqual(primary(state, president), hint('Tap a player', 'grave', 'danger'));
  assert.deepEqual(primary(state, president, president), hint('Tap a player', 'grave', 'danger'));
  assert.deepEqual(primary(state, president, targetId), {
    label: `Execute ${NAME(targetId)}`,
    hold: 'grave',
    variant: 'danger',
    disabled: false,
    intent: { kind: 'act', payload: { type: 'usePower', targetId } },
  });
  assertIdle(state, president);
});

test('primaryFor: peek ends with a tap on Done, whatever is picked', () => {
  const state = executive('peek');
  const president = presidentOf(state);
  const done: Primary = {
    label: 'Done',
    hold: 'tap',
    variant: 'primary',
    disabled: false,
    intent: { kind: 'act', payload: { type: 'usePower', targetId: null } },
  };
  assert.deepEqual(primary(state, president), done);
  assert.deepEqual(primary(state, president, 'b'), done);
  assertIdle(state, president);
});

test('primaryFor: claims alone are chips in the tray, not a commit', () => {
  const fresh = newGame();
  const president = presidentOf(fresh);
  const chancellorId = SEATS.find((s) => s.id !== president)!.id;
  const state = legislate(fresh, chancellorId);
  assert.notEqual(presidentOf(state), president);
  assert.ok(view(state, president).actions.some((a) => a.type === 'claim'));
  assert.equal(primary(state, president), null);
});

test('primaryFor: the dead have nothing to commit while the living vote', () => {
  const state = executive('execution');
  const president = presidentOf(state);
  const victim = state.players.find((p) => p.id !== president && p.role !== 'hitler')!.id;
  const after = play(state, { type: 'usePower', actorId: president, targetId: victim });
  const nominate = legalActions(after, presidentOf(after)).find((a) => a.type === 'nominate')!;
  const voting = play(after, nominate);
  assert.equal(voting.turn.phase, 'voting');
  assert.equal(primary(voting, victim, 'ja'), null);
  for (const p of voting.players) {
    if (p.alive) assert.deepEqual(primary(voting, p.id), hint('Tap a ballot'), p.id);
  }
});

test('primaryFor: at game over the host taps Back to lobby, guests get the waiting line', () => {
  const state: GameState = {
    ...newGame(),
    turn: { phase: 'gameOver', winner: 'liberal', reason: 'liberalPolicies' },
  };
  assert.deepEqual(primary(state, HOST), {
    label: 'Back to lobby',
    hold: 'tap',
    variant: 'primary',
    disabled: false,
    intent: { kind: 'end' },
  });
  assert.equal(waiting(state, HOST), null);
  for (const { id } of SEATS) {
    if (id === HOST) continue;
    assert.equal(primary(state, id), null, id);
    assert.equal(waiting(state, id), `Waiting on ${NAME(HOST)} to head back to the lobby.`, id);
  }
  assert.equal(primary(state, 'table'), null);
  assert.equal(waiting(state, 'table'), null);
});

test('waitingLine: nobody waits on the host before game over', () => {
  const state = newGame();
  for (const id of [...SEATS.map((s) => s.id), 'table']) {
    assert.equal(waiting(state, id), null, id);
  }
});
