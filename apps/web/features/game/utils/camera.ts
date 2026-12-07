import type { Phase, PlayerId, PlayerView } from '@secret-hitler/core';
import type { CloseUpKind } from './closeUp.ts';
import { MOMENT_STAGE, type Moment } from './moments.ts';
import { spotlightIds, turnActions } from './view.ts';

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
 * camera only reframes when it changes. `fromMoment` marks shots set by a big moment. A drifting
 * shot is a bystander's: the whole chamber, drifting toward `target`. `keep` are the benches that
 * must stay in frame: yours, then whoever the table waits on.
 */
export type Shot = {
  key: string;
  target: ShotTarget;
  zoom: number;
  drift: boolean;
  grade: Grade;
  fromMoment: boolean;
  keep: readonly PlayerId[];
};

export type ShotInput = {
  game: PlayerView;
  viewer: PlayerId;
  /** The big moment playing right now. */
  moment: Moment | null;
};

/** Size tier of the game frame, driven by the frame's container width. */
export type Tier = 'compact' | 'medium' | 'wide';

/**
 * `fit` is as far out as the camera pulls to keep the benches in `keep` above a close-up. A wide
 * shot or a crane frames the whole room as close as it fits, up to its zoom.
 */
export const Z = {
  fit: 0.3,
  crane: 0.94,
  wide: 1.3,
  seat: 1.25,
  deck: 1.4,
  pairMax: 1.4,
  max: 1.6,
} as const;

/** Extra scale the waiting drift reaches, once per shot. */
export const DRIFT = 0.04;

/**
 * Fraction of the camera box (the stage between the corner row, the rails and the caption) a close-up hides,
 * one source for the tray and the framing.
 */
export const CLOSEUP_COVER: Record<
  Tier,
  { turn: number; vote: number; claims: number; gameOver: number }
> = {
  compact: { turn: 0.5, vote: 0.4, claims: 0.3, gameOver: 0.55 },
  medium: { turn: 0.42, vote: 0.42, claims: 0.24, gameOver: 0.55 },
  wide: { turn: 0.38, vote: 0.38, claims: 0.22, gameOver: 0.5 },
};

/** The claims tray's content in px: its title, the prompt and one row of chips, with slack. */
export const CLAIMS_TRAY_PX = 128;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** A tray's title row and foot padding in px (`--tray-head`, `--tray-pb` in `dispatch.css`). */
const TRAY_FRAME = 48;

/**
 * What a phone's turn tray holds, by the box's height `h` in px: Ja! and Nein (`ballot`), a hand
 * or the peek's cards lying down (`card`, whose top 36% tucks under the row above).
 */
export const PHONE_OBJECT = {
  ballot: (h: number) => clamp(0.24 * h, 96, 140),
  card: (h: number) => clamp(0.27 * h, 112, 168),
} as const;

/**
 * A phone's turn tray in px, sized to its one move so the room above keeps the rest: the ballots
 * and the picked one's 8% rise; the fan, 1.5rem for its drop and the picked card's rise and
 * 1.5rem for the hint line (the peek's hint fits inside its drop); the veto's backs beside its
 * note and hold.
 */
const PHONE_TRAY: Partial<Record<CloseUpKind, (h: number) => number>> = {
  vote: (h) => TRAY_FRAME + 1.08 * PHONE_OBJECT.ballot(h),
  discard: (h) => TRAY_FRAME + 48 + 0.64 * PHONE_OBJECT.card(h),
  enact: (h) => TRAY_FRAME + 48 + 0.64 * PHONE_OBJECT.card(h),
  peek: (h) => TRAY_FRAME + 24 + 0.64 * Math.min(PHONE_OBJECT.card(h), 157),
  veto: () => TRAY_FRAME + 120,
};

/** A box shorter than this in px (a phone on its side) can't hold a turn tray at its share. */
export const SHORT_BOX = 360;

/**
 * Game over always leaves room for the replay, even on the table, which never gets a close-up.
 * A phone's turn tray is sized to its move (`PHONE_TRAY`, `stageHeight` the box's px) so the
 * room above keeps more of the box, never past a turn's share. The claims tray rises until its
 * chips fit, up to a turn's share. On a short box both rise toward their content, up to game
 * over's share.
 */
export function coverFor(
  kind: CloseUpKind | null,
  tier: Tier,
  phase: Phase,
  stageHeight = 0,
): number {
  const cover = CLOSEUP_COVER[tier];
  if (phase === 'gameOver') return cover.gameOver;
  if (kind === null) return 0;
  const tray = stageHeight > 0 ? PHONE_TRAY[kind] : undefined;
  if (tray && tier === 'compact') return Math.min(cover.turn, tray(stageHeight) / stageHeight);
  const short = stageHeight > 0 && stageHeight < SHORT_BOX;
  if (tray && short) {
    return Math.min(cover.gameOver, Math.max(cover.turn, tray(stageHeight) / stageHeight));
  }
  if (kind === 'vote') return cover.vote;
  if (kind !== 'claims') return cover.turn;
  const fit = stageHeight > 0 ? CLAIMS_TRAY_PX / stageHeight : 0;
  return Math.min(short ? cover.gameOver : cover.turn, Math.max(cover.claims, fit));
}

type Framed = { target: ShotTarget; zoom: number; drift: boolean };

const WIDE: ShotTarget = { kind: 'wide' };

const seat = (id: PlayerId | null): ShotTarget => (id === null ? WIDE : { kind: 'seat', id });

const pair = (a: PlayerId | null, b: PlayerId | null): ShotTarget =>
  a === null || b === null ? WIDE : { kind: 'pair', a, b };

const still = (target: ShotTarget, zoom: number): Framed => ({ target, zoom, drift: false });

/** The bystander shot: the whole chamber, drifting slowly toward whoever the table waits on. */
const waitOn = (target: ShotTarget): Framed => ({ target, zoom: Z.wide, drift: true });

function executiveShot(game: PlayerView, acting: boolean): Framed {
  const president = seat(game.presidentId);
  if (game.power === null) return still(president, Z.seat);
  if (!acting) return waitOn(president);
  switch (game.power) {
    case 'peek':
      return still({ kind: 'deck' }, Z.deck);
    case 'investigate':
    case 'specialElection':
    case 'execution':
      return still(WIDE, Z.wide);
    default: {
      const unreachable: never = game.power;
      return unreachable;
    }
  }
}

/** One row of the shot table. Acting means a turn move: claims alone never move the camera. */
function viewShot(game: PlayerView, viewer: PlayerId): Framed {
  const acting = turnActions(game).length > 0;
  const president = seat(game.presidentId);
  switch (game.phase) {
    case 'nominating':
      return acting ? still(WIDE, Z.wide) : waitOn(president);
    case 'voting':
      return acting
        ? still(pair(game.presidentId, game.chancellorId), Z.pairMax)
        : still(WIDE, Z.wide);
    case 'legislativePresident':
      return acting ? still(seat(viewer), Z.seat) : waitOn(president);
    case 'legislativeChancellor':
      return acting ? still(seat(viewer), Z.seat) : waitOn(seat(game.chancellorId));
    case 'vetoPending':
      return acting
        ? still(pair(game.chancellorId, viewer), Z.pairMax)
        : waitOn(pair(game.presidentId, game.chancellorId));
    case 'executive':
      return executiveShot(game, acting);
    case 'gameOver':
      return still({ kind: 'crane' }, Z.wide);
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

function momentShot(moment: Moment, keep: readonly PlayerId[]): Shot {
  const { zoom, grade } = MOMENT_STAGE[moment.kind];
  const target = momentTarget(moment);
  return {
    key: `moment:${moment.kind}:${moment.at}:${targetKey(target)}`,
    target,
    zoom,
    drift: false,
    grade,
    fromMoment: true,
    keep,
  };
}

/**
 * The camera's shot for this viewer, derived only from the view. A playing moment wins. Picks
 * never move it: the ring on the stage marks them while every other target stays in view.
 */
export function shotFor({ game, viewer, moment }: ShotInput): Shot {
  const keep = [...new Set([viewer, ...spotlightIds(game)])];
  if (moment) return momentShot(moment, keep);
  const { target, zoom, drift } = viewShot(game, viewer);
  const grade: Grade =
    game.phase === 'executive' && game.power === 'execution' ? 'execution' : 'none';
  return {
    key: `${game.phase}:${game.log.length}:${targetKey(target)}`,
    target,
    zoom,
    drift,
    grade,
    fromMoment: false,
    keep,
  };
}
