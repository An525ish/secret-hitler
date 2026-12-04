import type { Rng } from '../rng.ts';
import type { GameState, PlayerId } from '../types.ts';
import { advanceTracker, enactPolicy, reshuffleIfNeeded, turnIn } from './flow.ts';

export function discard(state: GameState, index: number, rng: Rng): void {
  if (state.turn.phase === 'legislativePresident') {
    const { presidentId, chancellorId, hand } = state.turn;
    const [discarded] = hand.splice(index, 1);
    state.board.discardPile.push(discarded!);
    state.sessions.at(-1)!.chancellorHand = [...hand];
    state.turn = {
      phase: 'legislativeChancellor',
      presidentId,
      chancellorId,
      hand,
      vetoRejected: false,
    };
    return;
  }

  const { presidentId, chancellorId, hand } = turnIn(state, 'legislativeChancellor');
  const [discarded] = hand.splice(index, 1);
  const enacted = hand[0]!;
  state.board.discardPile.push(discarded!);
  state.sessions.at(-1)!.enacted = enacted;
  enactPolicy(state, enacted, { presidentId, chancellorId }, rng);
}

export function proposeVeto(state: GameState): void {
  const { presidentId, chancellorId, hand } = turnIn(state, 'legislativeChancellor');
  state.turn = { phase: 'vetoPending', presidentId, chancellorId, hand };
  state.log.push({ type: 'vetoProposed', chancellorId });
}

export function respondVeto(state: GameState, accept: boolean, rng: Rng): void {
  const { presidentId, chancellorId, hand } = turnIn(state, 'vetoPending');
  state.log.push({ type: 'vetoResolved', presidentId, accepted: accept });

  if (!accept) {
    state.turn = {
      phase: 'legislativeChancellor',
      presidentId,
      chancellorId,
      hand,
      vetoRejected: true,
    };
    return;
  }

  state.board.discardPile.push(...hand);
  reshuffleIfNeeded(state, rng);
  advanceTracker(state, rng);
}

export function claim(state: GameState, actorId: PlayerId, liberals: number): void {
  const session = state.sessions.at(-1)!;
  const office = session.presidentId === actorId ? 'president' : 'chancellor';
  session.claims[office] = liberals;
  state.log.push({ type: 'claim', playerId: actorId, office, liberals });
}
