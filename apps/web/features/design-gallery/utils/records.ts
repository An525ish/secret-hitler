import {
  apply,
  createGame,
  createSeededRng,
  legalActions,
  project,
  type Action,
  type GameState,
  type LobbySeat,
  type LogEntry,
  type PlayerId,
  type PlayerView,
  type Policy,
} from '@secret-hitler/core';

/** Seven seats, so the Fascist track has investigate, special election and executions. */
const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve', 'Fay', 'Gus'];
const SEATS = NAMES.map((name, i) => ({ id: `s${i}`, name }));

export const RECORD_ROSTER: LobbySeat[] = SEATS.map((s, i) => ({
  ...s,
  avatar: i * 3 + 1,
  connected: i !== 4,
}));

const L: Policy = 'liberal';
const F: Policy = 'fascist';
/**
 * Officers drop the first card each, so each hand enacts its third: F, L, F (investigate),
 * F (special election), F (execution). The deck reshuffles after that.
 */
const DECK: Policy[] = [L, F, F, F, L, L, L, F, F, F, F, F, F, F, F, L, L];

const rng = createSeededRng(11);

/** Round 2 is voted down; elsewhere a seat or two votes Nein, so tallies differ. */
function voteOf(state: GameState, index: number): 'ja' | 'nein' {
  const rounds = state.log.filter((e) => e.type === 'nominated').length;
  return rounds === 2 || (rounds + index) % 4 === 0 ? 'nein' : 'ja';
}

/** Never Hitler as Chancellor or target; Presidents claim one Liberal, Chancellors none. */
function pick(state: GameState, actorId: PlayerId, actions: Action[]): Action {
  const hitler = state.players.find((p) => p.role === 'hitler')!.id;
  const index = SEATS.findIndex((s) => s.id === actorId);
  const president = 'presidentId' in state.turn && state.turn.presidentId === actorId;
  const preferred = actions.find((a) => {
    if (a.type === 'nominate') return a.chancellorId !== hitler;
    if (a.type === 'usePower') return a.targetId !== hitler;
    if (a.type === 'vote') return a.vote === voteOf(state, index);
    if (a.type === 'claim') return a.liberals === (president ? 1 : 0);
    return a.type === 'proposeVeto';
  });
  return preferred ?? actions[0]!;
}

function step(state: GameState): GameState {
  for (const { id } of state.players) {
    const actions = legalActions(state, id);
    const claim = actions.filter((a) => a.type === 'claim');
    if (claim.length > 0) return apply(state, pick(state, id, claim), rng);
  }
  for (const { id } of state.players) {
    const actions = legalActions(state, id);
    if (actions.length > 0) return apply(state, pick(state, id, actions), rng);
  }
  throw new Error(`No one can act in ${state.turn.phase}`);
}

function runUntil(start: GameState, done: (s: GameState) => boolean): GameState {
  let state = start;
  for (let i = 0; i < 600 && !done(state); i++) state = step(state);
  return state;
}

const count = (state: GameState, type: LogEntry['type']) =>
  state.log.filter((e) => e.type === type).length;

function lastOf<T extends LogEntry['type']>(state: GameState, type: T) {
  return state.log.findLast((e): e is Extract<LogEntry, { type: T }> => e.type === type);
}

const created = createGame(SEATS, createSeededRng(5));
const start: GameState = { ...created, board: { ...created.board, drawPile: [...DECK] } };
const early = runUntil(start, (s) => count(s, 'election') === 2);
const mid = runUntil(early, (s) => count(s, 'specialElection') === 1);
const executed = runUntil(mid, (s) => count(s, 'executed') === 1);
const over = runUntil(executed, (s) => s.turn.phase === 'gameOver');

const vetoer = (s: GameState) =>
  s.players.find((p) => legalActions(s, p.id).some((a) => a.type === 'proposeVeto'))?.id;
const vetoTurn = runUntil(executed, (s) => !!vetoer(s) || s.turn.phase === 'gameOver');
const vetoChancellor = vetoer(vetoTurn);

/** The Chancellor's two cards with veto unlocked, so the Propose veto key shows. */
export const VETO_HAND: PlayerView | null = vetoChancellor
  ? project(vetoTurn, vetoChancellor)
  : null;

export type RecordStory = { label: string; game: PlayerView; playerId: PlayerId };

/** The same game at five points, each on the records that show it best, seen by Ada. */
export const RECORD_STORIES: RecordStory[] = [
  { label: 'Away, before any vote', game: project(start, SEATS[0]!.id), playerId: SEATS[4]!.id },
  {
    label: 'Early game',
    game: project(early, SEATS[0]!.id),
    playerId: lastOf(early, 'nominated')!.chancellorId,
  },
  {
    label: 'Mid game, claims and powers',
    game: project(mid, SEATS[0]!.id),
    playerId: lastOf(mid, 'investigated')?.presidentId ?? SEATS[1]!.id,
  },
  {
    label: 'Investigated',
    game: project(mid, SEATS[0]!.id),
    playerId: lastOf(mid, 'investigated')?.targetId ?? SEATS[1]!.id,
  },
  {
    label: 'Executed',
    game: project(executed, SEATS[0]!.id),
    playerId: lastOf(executed, 'executed')?.targetId ?? SEATS[1]!.id,
  },
  {
    label: 'Game over, role revealed',
    game: project(over, SEATS[0]!.id),
    playerId: lastOf(over, 'executed')?.presidentId ?? SEATS[1]!.id,
  },
];
