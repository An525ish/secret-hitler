import type { GameActionPayload, PlayerId, PlayerView, Vote } from '@secret-hitler/core';
import { nameOf, targetIds, turnActions, type TurnAction } from './view.ts';

/** This turn's local pick: a seat, a ballot, or a card's position in `hand`. */
export type TurnPick = PlayerId | Vote | number | null;

/** `commit` and `grave` are holds. `tap` is for moves that are not irreversible picks. */
export type HoldKind = 'commit' | 'grave' | 'tap';

export const HOLD_MS = { commit: 700, grave: 1500 } as const;

export type PrimaryIntent = { kind: 'act'; payload: GameActionPayload } | { kind: 'end' };

/** The bottom bar's one commit. Disabled until a legal pick exists; the label says what to pick. */
export type Primary = { label: string; hold: HoldKind; variant: 'primary' | 'danger' } & (
  { disabled: true; intent: null } | { disabled: false; intent: PrimaryIntent }
);

export type PrimaryInput = { game: PlayerView; hostId: PlayerId; pick: TurnPick };

type Style = Pick<Primary, 'hold' | 'variant'>;

const COMMIT: Style = { hold: 'commit', variant: 'primary' };
const GRAVE: Style = { hold: 'grave', variant: 'danger' };
const TAP: Style = { hold: 'tap', variant: 'primary' };

export const BALLOT_LABEL: Record<Vote, string> = { ja: 'Ja!', nein: 'Nein' };

const ready = (style: Style, label: string, intent: PrimaryIntent): Primary => ({
  ...style,
  label,
  disabled: false,
  intent,
});

const idle = (style: Style, label: string): Primary => ({
  ...style,
  label,
  disabled: true,
  intent: null,
});

const act = (payload: GameActionPayload): PrimaryIntent => ({ kind: 'act', payload });

const can = (game: PlayerView, type: TurnAction['type']) =>
  turnActions(game).some((a) => a.type === type);

/** Nominate and targeted powers: the pick counts only if it is a legal target in `actions`. */
function seatPick(
  game: PlayerView,
  pick: TurnPick,
  style: Style,
  label: (name: string) => string,
  payload: (id: PlayerId) => GameActionPayload,
): Primary | null {
  const targets = targetIds(turnActions(game));
  if (targets.length === 0) return null;
  const id = targets.find((t) => t === pick);
  return id === undefined
    ? idle(style, 'Tap a player')
    : ready(style, label(nameOf(game, id)), act(payload(id)));
}

function votePick(game: PlayerView, pick: TurnPick): Primary | null {
  const ballots = turnActions(game).flatMap((a) => (a.type === 'vote' ? [a.vote] : []));
  if (ballots.length === 0) return null;
  const vote = ballots.find((b) => b === pick);
  return vote
    ? ready(COMMIT, `Vote ${BALLOT_LABEL[vote]}`, act({ type: 'vote', vote }))
    : idle(COMMIT, 'Tap a ballot');
}

/** Cards are picked by position. The Chancellor picks the card to enact, so we discard the other. */
function cardPick(game: PlayerView, pick: TurnPick, verb: 'Discard' | 'Enact'): Primary | null {
  const { hand } = game;
  if (!hand || !can(game, 'discard')) return null;
  if (typeof pick !== 'number' || hand[pick] === undefined) {
    return idle(COMMIT, `Pick a policy to ${verb.toLowerCase()}`);
  }
  const index = verb === 'Discard' ? pick : hand.length - 1 - pick;
  return ready(COMMIT, `${verb} policy ${pick + 1}`, act({ type: 'discard', index }));
}

function powerPick(game: PlayerView, pick: TurnPick): Primary | null {
  const use = (targetId: PlayerId): GameActionPayload => ({ type: 'usePower', targetId });
  switch (game.power) {
    case 'peek':
      return can(game, 'usePower')
        ? ready(TAP, 'Done', act({ type: 'usePower', targetId: null }))
        : null;
    case 'investigate':
      return seatPick(game, pick, COMMIT, (name) => `Investigate ${name}`, use);
    case 'specialElection':
      return seatPick(game, pick, COMMIT, (name) => `Make ${name} President`, use);
    case 'execution':
      return seatPick(game, pick, GRAVE, (name) => `Execute ${name}`, use);
    case null:
      return null;
    default: {
      const unreachable: never = game.power;
      return unreachable;
    }
  }
}

/**
 * The bottom bar's commit for this viewer. Null when there is nothing to commit: waiting, dead,
 * claims only, the table, or a guest at game over (see `waitingLine`). Legality comes only from
 * `game.actions`; a pick that matches no legal move leaves the commit disabled.
 */
export function primaryFor({ game, hostId, pick }: PrimaryInput): Primary | null {
  switch (game.phase) {
    case 'nominating':
      return seatPick(
        game,
        pick,
        COMMIT,
        (name) => `Nominate ${name}`,
        (chancellorId) => ({ type: 'nominate', chancellorId }),
      );
    case 'voting':
      return votePick(game, pick);
    case 'legislativePresident':
      return cardPick(game, pick, 'Discard');
    case 'legislativeChancellor':
      return cardPick(game, pick, 'Enact');
    case 'vetoPending':
      return can(game, 'respondVeto')
        ? ready(COMMIT, 'Refuse veto', act({ type: 'respondVeto', accept: false }))
        : null;
    case 'executive':
      return powerPick(game, pick);
    case 'gameOver':
      return game.viewerId === hostId ? ready(TAP, 'Back to lobby', { kind: 'end' }) : null;
    default: {
      const unreachable: never = game.phase;
      return unreachable;
    }
  }
}

/** The caption line a guest sees at game over, where `primaryFor` gives them no button. */
export function waitingLine({ game, hostId }: Omit<PrimaryInput, 'pick'>): string | null {
  if (game.phase !== 'gameOver' || game.viewerId === null || game.viewerId === hostId) return null;
  return `Waiting on ${nameOf(game, hostId)} to head back to the lobby.`;
}
