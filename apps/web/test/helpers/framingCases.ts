import {
  CLOSEUP_COVER,
  Z,
  coverFor,
  type Shot,
  type ShotTarget,
} from '../../features/game/utils/camera.ts';
import { framingFor } from '../../features/game/utils/framing.ts';
import { rostrumBox } from '../../features/game/utils/seats.ts';
import { boxOf, viewportOf, type Case, type Screen } from './screens.ts';
import { tableOf } from './shots.ts';

export const COUNTS = [5, 6, 7, 8, 9, 10];
export const GAME_OVER = Object.values(CLOSEUP_COVER).map((c) => c.gameOver);
/** A landscape phone's 240 px box can't keep `keep` whole and the corner row clear: fog wins. */
const FOG_BOUND = new Set(['915 × 412']);
export const roomy = (s: Screen) => !FOG_BOUND.has(s.label);

export const WIDE: ShotTarget = { kind: 'wide' };
export const CRANE: ShotTarget = { kind: 'crane' };
const DECK: ShotTarget = { kind: 'deck' };
export const seat = (id: string): ShotTarget => ({ kind: 'seat', id });
export const pair = (a: string, b: string): ShotTarget => ({ kind: 'pair', a, b });
const MOVES = ['vote', 'discard', 'peek', 'veto'] as const;
export const near = (actual: number, expected: number, by: number) =>
  Math.abs(actual - expected) <= by;
/** The rostrum as drawn on this screen's box, in stage percent. */
export const drawn = (s: Screen) => rostrumBox(s.orientation, boxOf(s).width, boxOf(s).height);

/** The targets a shot can aim at while `keep` must stay whole, at their `shotFor` zooms. */
export function targetsFor(keep: string[]): [ShotTarget, number][] {
  const [you, a, b] = keep;
  if (!a)
    return [
      [WIDE, Z.wide],
      [CRANE, Z.wide],
      [DECK, Z.deck],
      [seat(you!), Z.seat],
    ];
  const targets: [ShotTarget, number][] = [
    [DECK, Z.deck],
    [seat(a), Z.seat],
  ];
  if (b) targets.push([pair(a, b), Z.pairMax]);
  return targets;
}

export const caseOf = (
  screen: Screen,
  n: number,
  cover: number,
  shot: Shot,
  badges = false,
): Case => ({
  label: `${screen.label} n=${n} cover=${cover.toFixed(3)} keep=${shot.keep} ${JSON.stringify(shot.target)}${shot.drift ? ' drift' : ''}${badges ? ' badges' : ''}`,
  screen,
  shot,
  seats: tableOf(n, screen.orientation),
  viewport: viewportOf(screen, cover, badges),
});

/** No tray, a turn's share, each move's tray and the claims tray (risen on a short box). */
export const playCovers = (s: Screen) => [
  0,
  CLOSEUP_COVER[s.tier].turn,
  ...MOVES.map((k) => coverFor(k, s.tier, 'voting', boxOf(s).height)),
  coverFor('claims', s.tier, 'legislativePresident', boxOf(s).height),
];

export const frame = (c: Case) => framingFor(c.shot, c.seats, c.viewport);
