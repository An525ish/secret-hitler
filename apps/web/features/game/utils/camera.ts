import type { Phase, PlayerId, PlayerView } from '@secret-hitler/core';
import type { CloseUpKind } from './closeUp.ts';
import { MOMENT_STAGE, type Moment } from './moments.ts';
import { spotlightIds, turnActions, turnKey } from './view.ts';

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
 * one source for the tray and the framing. `gameOver` caps a move's tray on a short box; `replay`
 * is the replay's share, small enough that the rostrum and every bench stay whole above it.
 */
export const CLOSEUP_COVER: Record<
  Tier,
  { turn: number; vote: number; claims: number; gameOver: number; replay: number }
> = {
  compact: { turn: 0.5, vote: 0.4, claims: 0.3, gameOver: 0.55, replay: 0.38 },
  medium: { turn: 0.42, vote: 0.42, claims: 0.24, gameOver: 0.55, replay: 0.36 },
  wide: { turn: 0.38, vote: 0.38, claims: 0.22, gameOver: 0.5, replay: 0.32 },
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** A tray's title row and foot padding in px (`--tray-head`, `--tray-pb` in `dispatch.css`). */
export const TRAY_FRAME = 48;

/** A line over the move (hint, who-line, claims prompt) and the 12 px under it. */
export const TRAY_LINE = 28;

/** A box shorter than this in px (a phone on its side) can't hold a turn tray at its share. */
export const SHORT_BOX = 360;

/**
 * The tallest each object grows to in px, by the box's height `h`: Ja! and Nein (`ballot`) and
 * a policy card (`card`). Phones scale with the box; wider tiers sit at the CSS caps (12rem
 * ballots, 7.5rem-wide cards; the peek's are 7rem, the veto's backs 5.5rem).
 */
const TRAY_OBJECT = {
  ballot: (h: number, tier: Tier) => (tier === 'compact' ? clamp(0.28 * h, 112, 168) : 192),
  card: (h: number, tier: Tier) => (tier === 'compact' ? clamp(0.27 * h, 112, 168) : 168),
} as const;

/**
 * How much of its height an object's tallest pose takes (`--span` in the close-ups): held, a
 * `tilt-card` straightens and tilts up to 30°, about 84%, and lying, the fan's turned corners
 * dip 4% under it; a raised ballot tilts the same way and grows 3%. The dossier's lone card
 * needs its 84%. Under reduced motion they lie flat and the CSS shrinks them to fit.
 */
export const CARD_SPAN = 0.88;
export const BALLOT_SPAN = 0.88;

type Content = (h: number, tier: Tier, short: boolean) => number;

const hand: Content = (h, tier, short) =>
  TRAY_FRAME + (short ? 0 : TRAY_LINE) + CARD_SPAN * TRAY_OBJECT.card(h, tier);

/**
 * Each tray's content in px: the frame, its line (the vote's who-line only on a tall box from
 * the medium tier; no hand hint on a short box), the raise's headroom and the object. The veto's
 * two backs sit beside its note; the dossier is a 6rem card's 84% in a folder 60 px taller; the
 * claims fit one row of tiles under the prompt (a phone's four fill its width by then).
 */
const TRAY: Partial<Record<CloseUpKind, Content>> = {
  vote: (h, tier, short) =>
    TRAY_FRAME +
    (tier === 'compact' || short ? 0 : TRAY_LINE) +
    BALLOT_SPAN * TRAY_OBJECT.ballot(h, tier),
  discard: hand,
  enact: hand,
  peek: (h, tier) =>
    TRAY_FRAME + TRAY_LINE + CARD_SPAN * Math.min(TRAY_OBJECT.card(h, tier), 156.8),
  veto: (_, tier) => TRAY_FRAME + 20 + (tier === 'compact' ? 100 : 123.2),
  investigation: () => TRAY_FRAME + 60 + 0.84 * 134.4,
  claims: (_, tier) => (tier === 'compact' ? 152 : 165),
};

/**
 * Game over always leaves room for the replay, even on the table, which never gets a close-up:
 * its share, the most that keeps every bench and its role sign whole above it, or the whole of
 * a short box, where the share is too low for a frame. Hidden, it keeps only its title row, and
 * the room gets the rest. Every other tray is its content (`TRAY`, `stageHeight` the box's px),
 * so the room keeps the rest of the box, never past its share: the vote's or a turn's.
 * Unmeasured, a tray takes its share.
 */
export function coverFor(
  kind: CloseUpKind | null,
  tier: Tier,
  phase: Phase,
  stageHeight = 0,
  replayHidden = false,
): number {
  const cover = CLOSEUP_COVER[tier];
  if (phase === 'gameOver') {
    if (stageHeight <= 0) return cover.replay;
    if (replayHidden) return Math.min(1, TRAY_FRAME / stageHeight);
    return stageHeight < SHORT_BOX ? 1 : cover.replay;
  }
  if (kind === null) return 0;
  const share = kind === 'vote' ? cover.vote : kind === 'claims' ? cover.claims : cover.turn;
  const content = TRAY[kind];
  if (!content || stageHeight <= 0) return share;
  const short = stageHeight < SHORT_BOX;
  const cap = short ? cover.gameOver : kind === 'vote' ? cover.vote : cover.turn;
  return Math.min(cap, content(stageHeight, tier, short) / stageHeight);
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
      return still(WIDE, Z.wide);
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
    key: `${turnKey(game)}:${targetKey(target)}`,
    target,
    zoom,
    drift,
    grade,
    fromMoment: false,
    keep,
  };
}
