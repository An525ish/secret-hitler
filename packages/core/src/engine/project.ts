import type { MySession, PlayerView, PublicPlayer } from '../protocol/view.ts';
import { HAND_SIZE, HITLER_KNOWS_FASCISTS_MAX, powerTrack } from './constants.ts';
import { legalActions } from './legal.ts';
import { findPlayer, isTermLimited, isVetoUnlocked, partyOf } from './rules.ts';
import type { GameState, Player, PlayerId, Role } from './types.ts';

/**
 * The only way state leaves the server. Built from an allowlist: nothing is copied
 * from `state` unless this viewer is entitled to it. A viewer with no seat sees public info.
 */
export function project(state: GameState, viewer: PlayerId): PlayerView {
  const me = findPlayer(state, viewer);
  const turn = state.turn;
  const over = turn.phase === 'gameOver';
  const presidentId = 'presidentId' in turn ? turn.presidentId : null;
  const chancellorId = 'chancellorId' in turn ? turn.chancellorId : null;
  const votes = turn.phase === 'voting' ? turn.votes : {};
  const investigated = new Set(state.investigations.map((i) => i.targetId));

  const players: PublicPlayer[] = state.players.map((p) => {
    const role = over ? p.role : knownRole(state, me, p);
    const investigatedParty = state.investigations.find(
      (i) => i.presidentId === me?.id && i.targetId === p.id,
    )?.party;
    return {
      id: p.id,
      name: p.name,
      alive: p.alive,
      role,
      party: role ? partyOf(role) : (investigatedParty ?? null),
      termLimited: isTermLimited(state, p.id),
      investigated: investigated.has(p.id),
      hasVoted: p.id in votes,
    };
  });

  const holdsHand =
    me &&
    ((turn.phase === 'legislativePresident' && turn.presidentId === me.id) ||
      ((turn.phase === 'legislativeChancellor' || turn.phase === 'vetoPending') &&
        turn.chancellorId === me.id));
  const peeking =
    me && turn.phase === 'executive' && turn.power === 'peek' && presidentId === me.id;

  return {
    viewerId: viewer,
    phase: turn.phase,
    players,
    presidentId,
    chancellorId,
    board: {
      liberal: state.board.liberal,
      fascist: state.board.fascist,
      electionTracker: state.board.electionTracker,
      drawCount: state.board.drawPile.length,
      discardCount: state.board.discardPile.length,
      powers: [...powerTrack(state.players.length)],
      vetoUnlocked: isVetoUnlocked(state),
    },
    power: turn.phase === 'executive' ? turn.power : null,
    hand: holdsHand && 'hand' in turn ? [...turn.hand] : null,
    peek: peeking ? state.board.drawPile.slice(0, HAND_SIZE) : null,
    actions: me ? legalActions(state, me.id) : [],
    mySessions: me ? mySessions(state, me.id) : [],
    log: structuredClone(state.log),
    winner: over ? turn.winner : null,
    winReason: over ? turn.reason : null,
  };
}

function knownRole(state: GameState, me: Player | undefined, target: Player): Role | null {
  if (!me) return null;
  if (me.id === target.id) return target.role;
  if (target.role === 'liberal') return null;
  if (me.role === 'fascist') return target.role;
  const hitlerSeesTeam = me.role === 'hitler' && state.players.length <= HITLER_KNOWS_FASCISTS_MAX;
  return hitlerSeesTeam ? target.role : null;
}

function mySessions(state: GameState, id: string): MySession[] {
  return state.sessions.flatMap((s): MySession[] => {
    const base = { presidentId: s.presidentId, chancellorId: s.chancellorId, enacted: s.enacted };
    if (s.presidentId === id) return [{ ...base, office: 'president', seen: [...s.presidentHand] }];
    if (s.chancellorId === id && s.chancellorHand.length > 0) {
      return [{ ...base, office: 'chancellor', seen: [...s.chancellorHand] }];
    }
    return [];
  });
}
