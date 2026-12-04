import {
  apply,
  FASCIST_COUNT,
  createSeededRng,
  type Rng,
  createGame,
  type Action,
  type Board,
  type GameState,
  type Policy,
  type Role,
} from '@secret-hitler/core';

export const id = (i: number) => `p${i}`;

export function defaultRoles(count: number): Role[] {
  const fascists = FASCIST_COUNT[count]!;
  return [
    ...Array<Role>(count - fascists - 1).fill('liberal'),
    ...Array<Role>(fascists).fill('fascist'),
    'hitler',
  ];
}

interface GameOptions {
  count?: number;
  /** Role per seat, p0..pN. Defaults to liberals first, then fascists, Hitler last. */
  roles?: Role[];
  /** Top of draw pile first. */
  deck?: Policy[];
  board?: Partial<Omit<Board, 'drawPile'>>;
  presidentIndex?: number;
}

export function makeGame(opts: GameOptions = {}): GameState {
  const count = opts.roles?.length ?? opts.count ?? 5;
  const roles = opts.roles ?? defaultRoles(count);
  const seats = Array.from({ length: count }, (_, i) => ({ id: id(i), name: `Player ${i}` }));
  const state = createGame(seats, createSeededRng(1));
  const presidentIndex = opts.presidentIndex ?? 0;
  state.players.forEach((p, i) => (p.role = roles[i]!));
  state.rotationIndex = presidentIndex;
  state.turn = { phase: 'nominating', presidentId: id(presidentIndex) };
  state.log = [{ type: 'gameStarted', presidentId: id(presidentIndex) }];
  if (opts.deck) state.board.drawPile = [...opts.deck];
  Object.assign(state.board, opts.board);
  return state;
}

export const rng: Rng = createSeededRng(42);

export function act(state: GameState, action: Action): GameState {
  return apply(state, action, rng);
}

/** Every living player votes, `nein` for ids in `noVoters`. */
export function voteAll(state: GameState, noVoters: string[] = []): GameState {
  return state.players
    .filter((p) => p.alive)
    .reduce(
      (s, p) =>
        act(s, { type: 'vote', actorId: p.id, vote: noVoters.includes(p.id) ? 'nein' : 'ja' }),
      state,
    );
}

export function presidentOf(state: GameState): string {
  if (!('presidentId' in state.turn)) throw new Error('No president in this phase');
  return state.turn.presidentId;
}

/** Current President nominates and everyone votes ja. */
export function elect(state: GameState, chancellorId: string): GameState {
  const s = act(state, { type: 'nominate', actorId: presidentOf(state), chancellorId });
  return voteAll(s);
}

/** Current President nominates and the vote fails. */
export function failElection(state: GameState, chancellorId: string): GameState {
  const s = act(state, { type: 'nominate', actorId: presidentOf(state), chancellorId });
  return voteAll(
    s,
    s.players.map((p) => p.id),
  );
}

/** Elect, then President and Chancellor each discard index 0. */
export function legislate(state: GameState, chancellorId: string): GameState {
  const s = elect(state, chancellorId);
  const president = presidentOf(s);
  const s2 = act(s, { type: 'discard', actorId: president, index: 0 });
  return act(s2, { type: 'discard', actorId: chancellorId, index: 0 });
}
