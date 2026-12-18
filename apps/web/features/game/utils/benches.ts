import type { Office, PlayerId, PlayerView, PublicPlayer, Vote } from '@secret-hitler/core';
import { dispatchBox } from './tableCards.ts';
import { lastVotes } from './view.ts';

/** `off`: nobody is picking, or it's your own bench. `dim`: the viewer is picking, not this seat. */
export type SeatPick = 'off' | 'dim' | 'target' | 'selected';

/** The viewer's pick on the stage: the seats they may tap and the one they tapped. */
export type Picking = { targets: readonly PlayerId[]; selected: PlayerId | null };

/** How a bench reads while the viewer picks a seat (a nominee or a power's target). */
export function seatPick(id: PlayerId, viewerId: PlayerId, picking: Picking | null): SeatPick {
  if (!picking || picking.targets.length === 0 || id === viewerId) return 'off';
  if (!picking.targets.includes(id)) return 'dim';
  return picking.selected === id ? 'selected' : 'target';
}

/**
 * A bench's vote lamp and drape, from public facts only. `lamp`: lit, dim amber once its player
 * has voted (never how), or out when executed. `division`: the bench's vote when the house divides,
 * keyed by the election so every bench lights in the same commit. `house`: the lights coming up
 * at game over. Only what happened after `mountedAt` (the log length on mount) animates: `flare`
 * and `fresh`; a mid-game load gets `on` and `still`, or no division at all.
 */
export type BenchLamp = {
  lamp: 'lit' | 'voted' | 'out';
  division: { key: string; vote: Vote } | null;
  house: 'flare' | 'on' | null;
  drape: 'fresh' | 'still' | null;
};

export function benchLamp(game: PlayerView, player: PublicPlayer, mountedAt: number): BenchLamp {
  const { log, phase } = game;
  if (!player.alive) {
    const at = log.findLastIndex((e) => e.type === 'executed' && e.targetId === player.id);
    return { lamp: 'out', division: null, house: null, drape: at >= mountedAt ? 'fresh' : 'still' };
  }
  const voting = phase === 'voting';
  const at = voting ? -1 : log.findLastIndex((e) => e.type === 'election');
  const election = log[at];
  const vote = election?.type === 'election' ? election.votes[player.id] : undefined;
  const ended = phase === 'gameOver' ? log.findLastIndex((e) => e.type === 'gameOver') : null;
  return {
    lamp: voting && player.hasVoted ? 'voted' : 'lit',
    division: at >= mountedAt && vote ? { key: `e${at}`, vote } : null,
    house: ended === null ? null : ended >= mountedAt ? 'flare' : 'on',
    drape: null,
  };
}

/** A pick on the stage that would hand `id` an office: the ghost sign on that desk. */
export type Ghost = { id: PlayerId; office: Office };

/**
 * What lies on a bench's desk, from public facts only, so every seat sees the same desks.
 * `sign`: the brass office sign (`nominee` while the table votes on them, `ghost` for the
 * viewer's pick). `ballot`: held up face down once its player has voted (never how), then face up
 * from the division until the next nomination, which clears it once no big moment is playing (a
 * failed vote's poster still shows it); `reveal` when the table watched it turn. `box`: cards in the sealed dispatch box here, `from` the deck or the President's desk.
 * `dossier`: the President is investigating. `envelope`: your sealed role, on your desk only.
 */
export type Desk = {
  sign: { office: Office; nominee: boolean; ghost: boolean } | null;
  ballot: { vote: Vote | null; reveal: boolean } | null;
  box: { cards: number; from: 'deck' | PlayerId } | null;
  dossier: boolean;
  envelope: boolean;
};

function signOf(game: PlayerView, id: PlayerId, ghost: Ghost | null): Desk['sign'] {
  if (ghost?.id === id) return { office: ghost.office, nominee: false, ghost: true };
  if (id === game.presidentId) return { office: 'president', nominee: false, ghost: false };
  if (id !== game.chancellorId) return null;
  return { office: 'chancellor', nominee: game.phase === 'voting', ghost: false };
}

function ballotOf(
  game: PlayerView,
  player: PublicPlayer,
  mountedAt: number,
  momentPlaying: boolean,
): Desk['ballot'] {
  if (game.phase === 'voting') return player.hasVoted ? { vote: null, reveal: false } : null;
  if (game.phase === 'gameOver') return null;
  // The President is choosing a Chancellor: last round's ballots are down, after any moment.
  if (game.phase === 'nominating' && !momentPlaying) return null;
  const vote = lastVotes(game)?.[player.id];
  if (!vote) return null;
  return { vote, reveal: game.log.findLastIndex((e) => e.type === 'election') >= mountedAt };
}

export function deskOf(
  game: PlayerView,
  player: PublicPlayer,
  ghost: Ghost | null,
  mountedAt: number,
  momentPlaying = false,
): Desk {
  const { id } = player;
  const envelope = id === game.viewerId;
  if (!player.alive) return { sign: null, ballot: null, box: null, dossier: false, envelope };
  const box = dispatchBox(game);
  const handed = game.phase !== 'legislativePresident' && game.presidentId;
  return {
    sign: signOf(game, id, ghost),
    ballot: ballotOf(game, player, mountedAt, momentPlaying),
    box: box?.id === id ? { cards: box.cards, from: handed || 'deck' } : null,
    dossier: game.phase === 'executive' && game.power === 'investigate' && id === game.presidentId,
    envelope,
  };
}

/** Term-limited, shown only while a President nominates, and never on the President's bench. */
export function showsTermLimit(game: PlayerView, player: PublicPlayer): boolean {
  return (
    game.phase === 'nominating' &&
    player.alive &&
    player.termLimited &&
    player.id !== game.presidentId
  );
}
