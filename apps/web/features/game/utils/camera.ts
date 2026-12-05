import type { Phase, PlayerId, PlayerView } from '@secret-hitler/core';
import type { CloseUpKind } from './closeUp.ts';
import { MOMENT_STAGE, type Moment } from './moments.ts';
import { targetIds, turnActions } from './view.ts';

export type ShotTarget =
  | { kind: 'wide' }
  | { kind: 'seat'; id: PlayerId }
  | { kind: 'pair'; a: PlayerId; b: PlayerId }
  | { kind: 'deck' }
  | { kind: 'crane' };

/** Crimson light for execution beats. */
export type Grade = 'none' | 'execution';

/**
 * What the stage frames. `key` names the situation, so the same view gives the same key and the
 * camera only reframes when it changes. `fromMoment` marks shots set by a big moment.
 */
export type Shot = {
  key: string;
  target: ShotTarget;
  zoom: number;
  drift: boolean;
  grade: Grade;
  fromMoment: boolean;
};

export type ShotInput = {
  game: PlayerView;
  /** `null` is the table view. */
  viewer: PlayerId | null;
  /** The viewer's pick on the stage (nominee or power target). */
  selected: PlayerId | null;
  /** The big moment playing right now. */
  moment: Moment | null;
};

/** Size tier of the game frame. The table route is always `table`. */
export type Tier = 'compact' | 'medium' | 'wide' | 'table';

export const Z = {
  wide: 1,
  crane: 0.94,
  waiting: 1.25,
  target: 1.35,
  deck: 1.4,
  pairMax: 1.4,
  max: 1.6,
} as const;

/** Extra scale the waiting drift reaches, once per shot. */
export const DRIFT = 0.04;

/** Fraction of the stage height a close-up hides, one source for the tray and the framing. */
export const CLOSEUP_COVER: Record<Tier, { turn: number; claims: number; gameOver: number }> = {
  compact: { turn: 0.5, claims: 0.22, gameOver: 0.7 },
  medium: { turn: 0.42, claims: 0.2, gameOver: 0.55 },
  wide: { turn: 0.38, claims: 0.18, gameOver: 0.5 },
  table: { turn: 0, claims: 0, gameOver: 0.45 },
};

/** Game over always leaves room for the replay, even on the table, which never gets a close-up. */
export function coverFor(kind: CloseUpKind | null, tier: Tier, phase: Phase): number {
  const cover = CLOSEUP_COVER[tier];
  if (phase === 'gameOver') return cover.gameOver;
  if (kind === null) return 0;
  return kind === 'claims' ? cover.claims : cover.turn;
}

type Framed = { target: ShotTarget; zoom: number; drift: boolean };

const WIDE: ShotTarget = { kind: 'wide' };

const seat = (id: PlayerId | null): ShotTarget => (id === null ? WIDE : { kind: 'seat', id });

const pair = (a: PlayerId | null, b: PlayerId | null): ShotTarget =>
  a === null || b === null ? WIDE : { kind: 'pair', a, b };

const still = (target: ShotTarget, zoom: number): Framed => ({ target, zoom, drift: false });

/** The bystander shot: closer on whoever the table waits on, with a slow drift. */
const waitOn = (target: ShotTarget, zoom: number = Z.waiting): Framed => ({
  target,
  zoom,
  drift: true,
});

function executiveShot(game: PlayerView, acting: boolean, pick: PlayerId | null): Framed {
  const president = seat(game.presidentId);
  if (game.power === null) return still(president, Z.waiting);
  if (!acting) return waitOn(president);
  switch (game.power) {
    case 'peek':
      return still({ kind: 'deck' }, Z.deck);
    case 'investigate':
    case 'specialElection':
    case 'execution':
      return pick ? still(seat(pick), Z.target) : still(WIDE, Z.wide);
    default: {
      const unreachable: never = game.power;
      return unreachable;
    }
  }
}

/** One row of the shot table. Acting means a turn move: claims alone never move the camera. */
function viewShot(game: PlayerView, viewer: PlayerId | null, pick: PlayerId | null): Framed {
  const acting = viewer !== null && turnActions(game).length > 0;
  const president = seat(game.presidentId);
  switch (game.phase) {
    case 'nominating':
      if (!acting) return waitOn(president);
      return pick ? still(seat(pick), Z.waiting) : still(WIDE, Z.wide);
    case 'voting':
      return acting
        ? still(pair(game.presidentId, game.chancellorId), Z.pairMax)
        : still(WIDE, Z.wide);
    case 'legislativePresident':
      return acting ? still(seat(viewer), Z.waiting) : waitOn(president);
    case 'legislativeChancellor':
      return acting ? still(seat(viewer), Z.waiting) : waitOn(seat(game.chancellorId));
    case 'vetoPending':
      return acting
        ? still(pair(game.chancellorId, viewer), Z.pairMax)
        : waitOn(pair(game.presidentId, game.chancellorId), Z.pairMax);
    case 'executive':
      return executiveShot(game, acting, pick);
    case 'gameOver':
      return still({ kind: 'crane' }, Z.crane);
    default: {
      const unreachable: never = game.phase;
      return unreachable;
    }
  }
}

function targetKey(target: ShotTarget): string {
  switch (target.kind) {
    case 'wide':
    case 'deck':
    case 'crane':
      return target.kind;
    case 'seat':
      return `seat-${target.id}`;
    case 'pair':
      return `pair-${target.a}-${target.b}`;
    default: {
      const unreachable: never = target;
      return unreachable;
    }
  }
}

function momentTarget(moment: Moment): ShotTarget {
  const { target } = MOMENT_STAGE[moment.kind];
  if (target.kind !== 'subject') return target;
  return moment.kind === 'execution' ? seat(moment.targetId) : WIDE;
}

function momentShot(moment: Moment): Shot {
  const { zoom, grade } = MOMENT_STAGE[moment.kind];
  const target = momentTarget(moment);
  return {
    key: `moment:${moment.kind}:${moment.at}:${targetKey(target)}`,
    target,
    zoom,
    drift: false,
    grade,
    fromMoment: true,
  };
}

/**
 * The camera's shot for this viewer, derived only from the view. A playing moment wins. A pick
 * counts only while it is one of the viewer's legal targets, so a stale pick never moves it.
 */
export function shotFor({ game, viewer, selected, moment }: ShotInput): Shot {
  if (moment) return momentShot(moment);
  const pick =
    selected !== null && targetIds(turnActions(game)).includes(selected) ? selected : null;
  const { target, zoom, drift } = viewShot(game, viewer, pick);
  const grade: Grade =
    game.phase === 'executive' && game.power === 'execution' ? 'execution' : 'none';
  return {
    key: `${game.phase}:${game.log.length}:${targetKey(target)}:${pick ?? ''}`,
    target,
    zoom,
    drift,
    grade,
    fromMoment: false,
  };
}
