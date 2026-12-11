import type { Phase, PlayerId, PlayerView } from '@secret-hitler/core';
import { actorId, turnActions } from './view.ts';

/** What the cue's paper shows besides the headline. */
export type CueFacts = {
  /** The engraved title over the headline: the stage of the session. */
  title: string;
  /** Portraits on the medallion: who the table waits on, or both names up for the vote. */
  faces: PlayerId[];
};

const TITLE: Record<Phase, string> = {
  nominating: 'Nomination',
  voting: 'The vote',
  legislativePresident: 'Legislative session',
  legislativeChancellor: 'Legislative session',
  vetoPending: 'Veto',
  executive: 'Executive power',
  gameOver: 'Verdict',
};

/**
 * Public facts only, the same for every seat. On your own move the paper is yours, so it shows
 * no portrait; at game over the benches wear the roles, so it shows none either.
 */
export function cueFacts(game: PlayerView): CueFacts {
  const yours = turnActions(game).length > 0 && game.phase !== 'gameOver';
  const title = yours && game.phase !== 'voting' ? 'Your move' : TITLE[game.phase];
  if (game.phase === 'voting') {
    const up = [game.presidentId, game.chancellorId];
    return { title, faces: up.filter((id): id is PlayerId => id !== null) };
  }
  const actor = actorId(game);
  const faces = actor !== null && actor !== game.viewerId ? [actor] : [];
  return { title, faces };
}
