import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import {
  legalActions,
  type Action,
  type GameState,
  type LogEntry,
  type Policy,
} from '@secret-hitler/core';
import {
  playerRecord,
  recordLines,
  type RecordFact,
} from '../../../../../features/game/utils/playerRecord.ts';
import {
  SEATS,
  newGame,
  nominateNext,
  play,
  presidentOf,
  view,
  voteAll,
} from '../../../../helpers/views.ts';

const name = (id: string) => id.toUpperCase();
const texts = (state: GameState, id: string) => {
  const game = view(state, id);
  return recordLines(game, playerRecord(game, id)).flatMap((g) => g.lines.map((l) => l.text));
};
const facts = (state: GameState, id: string): RecordFact[] =>
  playerRecord(view(state, id), id).rounds.flatMap((r) => r.facts);

/** Round 1 elected, enacted and claimed by both officers, then round 2 voted down. */
function story() {
  const start = newGame();
  const president = presidentOf(start);
  const { state: nominated, chancellorId: chancellor } = nominateNext(start);
  const elected = voteAll(nominated);
  const passed = play(elected, { type: 'discard', actorId: president, index: 0 });
  const enacted = play(passed, { type: 'discard', actorId: chancellor, index: 0 });
  const policy = enacted.log.findLast((e) => e.type === 'policyEnacted');
  assert.ok(policy?.type === 'policyEnacted');
  const byPresident = play(enacted, { type: 'claim', actorId: president, liberals: 1 });
  const claimed = play(byPresident, { type: 'claim', actorId: chancellor, liberals: 0 });
  const next = presidentOf(claimed);
  const nominee = legalActions(claimed, next).find(
    (a) => a.type === 'nominate' && a.chancellorId !== president,
  );
  assert.ok(nominee?.type === 'nominate');
  const second = play(claimed, nominee);
  const halfVoted = play(second, { type: 'vote', actorId: SEATS[0]!.id, vote: 'ja' });
  const failed = voteAll(second, 'nein');
  return {
    president,
    chancellor,
    policy: policy.policy,
    next,
    nominee: nominee.chancellorId,
    states: { elected, claimed, halfVoted, failed },
  };
}

/** Same seats and roles, but every card in the deck is Fascist, so each session enacts one. */
function fascistDeck(n: number): GameState {
  const state = newGame(n);
  const drawPile = state.board.drawPile.map((): Policy => 'fascist');
  return { ...state, board: { ...state.board, drawPile } };
}

/** Never picks Hitler as Chancellor or target; every vote passes and every veto is proposed. */
function pick(actions: Action[], state: GameState): Action {
  const hitler = state.players.find((p) => p.role === 'hitler')!.id;
  const preferred = actions.find((a) => {
    if (a.type === 'nominate') return a.chancellorId !== hitler;
    if (a.type === 'usePower') return a.targetId !== hitler;
    return a.type === 'vote' ? a.vote === 'ja' : a.type === 'proposeVeto';
  });
  return preferred ?? actions[0]!;
}

function runUntil(start: GameState, done: (s: GameState) => boolean): GameState {
  let state = start;
  for (let step = 0; step < 500; step++) {
    if (done(state)) return state;
    const turn = state.players
      .map((p) => legalActions(state, p.id).filter((a) => a.type !== 'claim'))
      .find((actions) => actions.length > 0);
    if (!turn) throw new Error(`No one can act in ${state.turn.phase}`);
    state = play(state, pick(turn, state));
  }
  throw new Error(`Gave up in ${state.turn.phase}`);
}

/** 7 seats, all-Fascist deck: investigate, special election, two executions, vetoes, a win. */
const midGame = runUntil(fascistDeck(7), (s) => s.board.fascist === 3);
const fullGame = runUntil(midGame, (s) => s.turn.phase === 'gameOver');

function entries<T extends LogEntry['type']>(state: GameState, type: T) {
  return state.log.filter((e): e is Extract<LogEntry, { type: T }> => e.type === type);
}

test('playerRecord: nobody has moves before the first nomination', () => {
  const start = newGame();
  const president = presidentOf(start);
  for (const { id } of SEATS) {
    const record = playerRecord(view(start, 'a'), id);
    assert.deepEqual(record.rounds, []);
    assert.deepEqual(recordLines(view(start, 'a'), record), []);
    assert.deepEqual(record.status, id === president ? ['president'] : []);
  }
});

test('playerRecord: offices, votes and claims, grouped by round, newest first', () => {
  const { president, chancellor, policy, next, nominee, states } = story();
  const game = view(states.failed, 'a');
  const record = playerRecord(game, president);

  assert.deepEqual(record.rounds, [
    {
      key: 'r2',
      round: 2,
      facts: [{ kind: 'vote', vote: 'nein', presidentId: next, chancellorId: nominee }],
    },
    {
      key: 'r1',
      round: 1,
      facts: [
        {
          kind: 'office',
          office: 'president',
          partnerId: chancellor,
          tally: { ja: 5, nein: 0 },
          outcome: policy,
        },
        { kind: 'vote', vote: 'ja', presidentId: president, chancellorId: chancellor },
        { kind: 'claim', office: 'president', liberals: 1 },
      ],
    },
  ]);

  const enacted = policy === 'liberal' ? 'Liberal' : 'Fascist';
  const groups = recordLines(game, record);
  assert.deepEqual(
    groups.map((g) => [g.title, g.lines.map((l) => l.text)]),
    [
      ['Round 2', [`Voted Nein on ${name(next)} and ${name(nominee)}`]],
      [
        'Round 1',
        [
          `President. Nominated ${name(chancellor)}. Elected 5 to 0. Enacted a ${enacted} policy.`,
          'Voted Ja!',
          'Claimed 2F 1L as President',
        ],
      ],
    ],
  );
  assert.equal(groups[1]?.lines[0]?.mark, policy);
});

test('playerRecord: the Chancellor’s side of the same government, and their claim', () => {
  const { president, chancellor, policy, states } = story();
  const first = playerRecord(view(states.failed, chancellor), chancellor).rounds.at(-1);
  const enacted = policy === 'liberal' ? 'Liberal' : 'Fascist';
  assert.deepEqual(first?.facts[0], {
    kind: 'office',
    office: 'chancellor',
    partnerId: president,
    tally: { ja: 5, nein: 0 },
    outcome: policy,
  });
  assert.ok(
    texts(states.failed, chancellor).includes(
      `Chancellor, nominated by ${name(president)}. Elected 5 to 0. Enacted a ${enacted} policy.`,
    ),
  );
  assert.ok(texts(states.failed, chancellor).includes('Claimed 2 Fascist as Chancellor'));
});

test('playerRecord: a failed election is on both candidates’ records', () => {
  const { next, nominee, states } = story();
  assert.equal(
    texts(states.failed, next)[0],
    `President. Nominated ${name(nominee)}. Voted down 0 to 5.`,
  );
  assert.equal(
    texts(states.failed, nominee)[0],
    `Chancellor, nominated by ${name(next)}. Voted down 0 to 5.`,
  );
  const office = facts(states.failed, next).find((f) => f.kind === 'office');
  assert.equal(office?.kind === 'office' && office.outcome, 'failed');
});

test('playerRecord: a vote still open shows no ballots, only that it is up for a vote', () => {
  const { next, nominee, states } = story();
  for (const { id } of SEATS) {
    const record = playerRecord(view(states.halfVoted, id), id);
    const voted = record.rounds.filter((r) => r.facts.some((f) => f.kind === 'vote'));
    assert.deepEqual(voted.map((r) => r.round), [1], id);
  }
  assert.equal(
    texts(states.halfVoted, next)[0],
    `President. Nominated ${name(nominee)}. Up for a vote.`,
  );
  assert.deepEqual(playerRecord(view(states.halfVoted, 'a'), nominee).status, ['nominee']);
  assert.deepEqual(playerRecord(view(states.halfVoted, 'a'), next).status, ['president']);
});

test('playerRecord: the sitting government and who is term-limited now', () => {
  const { president, chancellor, states } = story();
  const sitting = view(states.elected, 'a');
  assert.deepEqual(playerRecord(sitting, president).status, ['president']);
  assert.deepEqual(playerRecord(sitting, chancellor).status, ['chancellor']);
  assert.ok(texts(states.elected, chancellor)[0]?.endsWith('Elected 5 to 0. In session.'));

  const nominating = view(states.claimed, 'a');
  assert.ok(playerRecord(nominating, chancellor).status.includes('termLimited'));
  assert.ok(!playerRecord(nominating, president).status.includes('termLimited'));
});

test('playerRecord: targeted powers name both players, never an investigation’s result', () => {
  const [investigated] = entries(fullGame, 'investigated');
  const [special] = entries(fullGame, 'specialElection');
  assert.ok(investigated && special);
  const { presidentId: by, targetId: on } = investigated;
  const hasFact = (id: string, fact: RecordFact) =>
    facts(fullGame, id).some((f) => isDeepStrictEqual(f, fact));
  assert.ok(hasFact(by, { kind: 'power', power: 'investigate', targetId: on }));
  assert.ok(hasFact(on, { kind: 'targeted', power: 'investigate', presidentId: by }));
  assert.ok(texts(fullGame, by).includes(`Investigated ${name(on)}`));
  assert.ok(texts(fullGame, on).includes(`Investigated by ${name(by)}`));

  const { presidentId: caller, targetId: picked } = special;
  assert.ok(texts(fullGame, caller).includes(`Made ${name(picked)} the next President`));
  assert.ok(texts(fullGame, picked).includes(`Made President by ${name(caller)}`));
});

test('playerRecord: executions, on the executioner and the executed', () => {
  const executions = entries(fullGame, 'executed');
  assert.equal(executions.length, 2);
  for (const { presidentId, targetId } of executions) {
    const record = playerRecord(view(fullGame, presidentId), targetId);
    assert.ok(record.status.includes('executed'));
    assert.ok(texts(fullGame, targetId).includes(`Executed by ${name(presidentId)}`));
    assert.ok(texts(fullGame, presidentId).includes(`Executed ${name(targetId)}`));
  }
});

test('playerRecord: a peek has no target', () => {
  const state = runUntil(fascistDeck(5), (s) => entries(s, 'peeked').length > 0);
  const [entry] = entries(state, 'peeked');
  assert.ok(entry);
  const game = view(state, entry.presidentId);
  const lines = recordLines(game, playerRecord(game, entry.presidentId)).flatMap((g) => g.lines);
  assert.ok(lines.some((l) => l.text === 'Peeked at the deck' && l.mark === 'peek'));
});

test('playerRecord: an accepted veto is the government’s outcome', () => {
  const vetoes = entries(fullGame, 'vetoResolved').filter((e) => e.accepted);
  assert.ok(vetoes.length > 0);
  for (const { presidentId } of vetoes) {
    assert.ok(
      facts(fullGame, presidentId).some((f) => f.kind === 'office' && f.outcome === 'vetoed'),
    );
    assert.ok(texts(fullGame, presidentId).some((t) => t.endsWith('Vetoed both policies.')));
  }
});

test('playerRecord: roles appear only at game over', () => {
  for (const { id } of midGame.players) {
    const seen = midGame.players.map((v) => playerRecord(view(midGame, v.id), id).role);
    assert.ok(seen.every((role) => role === null), id);
  }
  for (const { id, role } of fullGame.players) {
    assert.equal(playerRecord(view(fullGame, 'a'), id).role, role);
  }
});

test('playerRecord: nothing secret, so every viewer reads the same record', () => {
  const roles = (state: GameState, viewer: string) =>
    view(state, viewer).players.map((p) => p.role);
  assert.ok(
    midGame.players.some((v) => !isDeepStrictEqual(roles(midGame, v.id), roles(midGame, 'a'))),
    'viewers do hold different secrets',
  );

  const { states } = story();
  for (const state of [...Object.values(states), midGame, fullGame]) {
    for (const { id } of state.players) {
      const seen = state.players.map(({ id: viewer }) => {
        const game = view(state, viewer);
        const record = playerRecord(game, id);
        return { record, lines: recordLines(game, record) };
      });
      for (const each of seen) assert.deepEqual(each, seen[0], `${id} in ${state.turn.phase}`);
    }
  }
});
