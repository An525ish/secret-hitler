import { project, type GameState, type PlayerView, type Policy } from '@secret-hitler/core';
import { act, enact, fresh, nominate, presidentOf, SEATS, voteAll } from './games';

export type RegisterExample = {
  title: string;
  game: PlayerView;
  moment: { kind: 'enact'; at: number; policy: Policy; chaos: boolean };
};

type Board = GameState['board'];

/**
 * Plays on, both officers steering toward `want`, until the board passes `done`: powers go on
 * anyone but Hitler, who never sits as Chancellor, so the game only ends on policies.
 */
function playUntil(start: GameState, want: Policy, done: (b: Board) => boolean): GameState {
  let state = start;
  const hitler = state.players.find((p) => p.role === 'hitler')!.id;
  for (let i = 0; i < 60 && !done(state.board); i++) {
    state =
      state.turn.phase === 'executive'
        ? act(state, presidentOf(state), (a) => a.type === 'usePower' && a.targetId !== hitler)
        : enact(state, want, hitler);
  }
  if (!done(state.board)) throw new Error('A gallery Register game never got there');
  return state;
}

/** Three failed elections in a row: the top policy goes through on its own. */
function failThree(start: GameState): GameState {
  let state = start;
  for (let i = 0; i < 3; i++) state = voteAll(nominate(state), 'nein');
  return state;
}

/** Chaos landing on the third Fascist slot, the 5-player policy peek: the first deal that does. */
function chaosOnPower(): GameState | null {
  for (let seed = 1; seed < 40; seed++) {
    const state = failThree(playUntil(fresh(5, seed), 'fascist', (b) => b.fascist === 2));
    if (state.board.fascist === 3 && state.board.liberal === 0) return state;
  }
  return null;
}

const fascists = (n: number, players = 5) =>
  playUntil(fresh(players), 'fascist', (b) => b.fascist === n);

/** The newest enactment in a view, shaped like the moment the queue would play. */
function example(title: string, state: GameState): RegisterExample {
  const game = project(state, SEATS[0]!.id);
  const at = game.log.findLastIndex((e) => e.type === 'policyEnacted');
  const entry = game.log[at];
  if (entry?.type !== 'policyEnacted') throw new Error('No enactment in this game');
  return { title, game, moment: { kind: 'enact', at, policy: entry.policy, chaos: entry.chaos } };
}

const skipped = chaosOnPower();

/** Every kind of Register: each policy, each power, the veto, both wins and chaos. */
export const REGISTERS: RegisterExample[] = [
  example(
    'Liberal',
    playUntil(fresh(), 'liberal', (b) => b.liberal === 1),
  ),
  example('Fascist', fascists(1)),
  example('Policy peek', fascists(3)),
  example('Investigate', fascists(2, 7)),
  example('Special election', fascists(3, 7)),
  example('Execution', fascists(4)),
  example('Veto unlocked', fascists(5)),
  example('Fascists win', fascists(6)),
  example(
    'Liberals win',
    playUntil(fresh(), 'liberal', (b) => b.liberal === 5),
  ),
  example('Chaos', failThree(fresh())),
  ...(skipped ? [example('Chaos skips a power', skipped)] : []),
];
