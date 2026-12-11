'use client';

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { LobbySeat, PlayerId, PlayerView, PublicPlayer } from '@secret-hitler/core';
import { SeatedDefs } from '@/shared/components/art';
import { Badge } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import {
  benchLamp,
  deskOf,
  seatPick,
  showsTermLimit,
  type Ghost,
  type Picking,
} from '../../utils/benches';
import { BALLOT_LABEL } from '../../utils/primary';
import { PILES, seatGap, type Orientation, type Point } from '../../utils/seats';
import { both, offset } from '../../utils/stagePoints';
import { lastVotes } from '../../utils/view';
import { PlayerRecord } from './PlayerRecord';
import { BENCH_H, Seat, type Bench } from './Seat';
import { pointVars, travelVars } from './TableObjects';

type Seats = Record<Orientation, ReadonlyMap<PlayerId, Point>>;

type Props = {
  game: PlayerView;
  /** Seat points per orientation, from `seatMap`: anchor first, then clockwise. */
  seats: Seats;
  /** Avatar and connection per player, from the room. */
  roster: readonly LobbySeat[];
  /** The viewer's pick on the stage. Absent (waiting players) means read-only seats. */
  picking?:
    | (Picking & {
        kind: 'pick' | 'execution';
        /** Called with the tapped seat, including the picked one (the caller clears it). */
        onPick: (id: PlayerId) => void;
      })
    | null;
  /** Benches the camera fades out of shot, from `Framing.cut`. */
  cut?: readonly PlayerId[] | undefined;
  /** Opens your role: the sealed envelope on your desk. */
  onRole?: (() => void) | undefined;
};

/** The ballot in front of the seat, for screen readers. */
function voteFact(player: PublicPlayer, game: PlayerView): string | null {
  if (game.phase === 'gameOver') return null;
  if (game.phase === 'voting') return player.hasVoted ? 'voted' : null;
  const vote = lastVotes(game)?.[player.id];
  return vote ? `voted ${BALLOT_LABEL[vote]}` : null;
}

/** Public facts only. Roles appear only at game over, as a visible badge. */
function factsFor(player: PublicPlayer, game: PlayerView, away: boolean, termLimited: boolean) {
  return [
    player.id === game.presidentId && 'President',
    player.id === game.chancellorId && 'Chancellor',
    voteFact(player, game),
    termLimited && 'term-limited',
    !player.alive && 'executed',
    away && 'away',
  ].filter((fact): fact is string => typeof fact === 'string');
}

/** The office a local pick would take: Chancellor (nominating) or President (special election). */
function ghostOf(game: PlayerView, picking: Props['picking']): Ghost | null {
  if (!picking?.selected) return null;
  if (game.phase === 'nominating') return { id: picking.selected, office: 'chancellor' };
  const special = game.phase === 'executive' && game.power === 'specialElection';
  return special ? { id: picking.selected, office: 'president' } : null;
}

/** The President before this one, once the office has passed on screen; null on mount. */
function usePreviousPresident(game: PlayerView): PlayerId | null {
  const [seen, setSeen] = useState({ now: game.presidentId, before: null as PlayerId | null });
  if (seen.now !== game.presidentId) {
    setSeen({ now: game.presidentId, before: seen.now ?? seen.before });
  }
  return seen.before;
}

/** Travel from `from` (a seat or the deck) to the bench at `id`, as `desk-travel` vars. */
function travelTo(seats: Seats, id: PlayerId, from: PlayerId | 'deck' | null) {
  if (!from || from === id) return undefined;
  const start = both((o) => (from === 'deck' ? PILES[o].deck : seats[o].get(from)));
  const end = both((o) => seats[o].get(id));
  return start && end ? travelVars(offset(start, end)) : undefined;
}

/** Inline vars that place a label-layer tile on its bench. */
function tileVars(seats: Seats, id: PlayerId) {
  const at = both((o) => seats[o].get(id));
  return at && pointVars(at);
}

/**
 * The label layer's benches, in clockwise DOM order from the viewer. Each `li` follows the camera
 * through `cam-label`, so the bench inside owns every other transition. Yours is the big one.
 * Over them, outside the "Players" list, sit the taps that aren't picks: another bench opens
 * that player's public record, your envelope opens your role, and the game-over role badges, so
 * a nearer bench never covers one. Lamps, drapes, ballots and props animate only for what
 * happens after mount.
 */
export function SeatLayer({ game, seats, roster, picking = null, cut = [], onRole }: Props) {
  const [mounted] = useState({ at: game.log.length, phase: game.phase });
  const live = game.log.length > mounted.at || game.phase !== mounted.phase;
  const [recordId, setRecordId] = useState<PlayerId | null>(null);
  const closeRecord = useCallback(() => setRecordId(null), []);
  const pickRef = useRef(picking?.onPick);
  useLayoutEffect(() => {
    pickRef.current = picking?.onPick;
  });
  const onPick = useCallback((id: PlayerId) => pickRef.current?.(id), []);
  const previousPresident = usePreviousPresident(game);
  const ghost = ghostOf(game, picking);
  const picks = picking !== null && picking.targets.length > 0;

  const gaps = {
    '--gap-p': seatGap(seats.portrait.size, 'portrait'),
    '--gap-l': seatGap(seats.landscape.size, 'landscape'),
  } as CSSProperties;
  const players = new Map(game.players.map((p) => [p.id, p]));
  const benches = [...seats.portrait.keys()].flatMap((id, order): Bench[] => {
    const player = players.get(id);
    if (!player || !seats.landscape.has(id)) return [];
    const seat = roster.find((s) => s.id === id);
    const away = !seat?.connected;
    const termLimited = showsTermLimit(game, player);
    const desk = deskOf(game, player, ghost, mounted.at);
    return [
      {
        id,
        name: player.name,
        isYou: id === game.viewerId,
        alive: player.alive,
        avatar: seat?.avatar ?? 0,
        away,
        order,
        pick: seatPick(id, game.viewerId, picking),
        execution: picking?.kind === 'execution',
        cut: cut.includes(id),
        lamp: benchLamp(game, player, mounted.at),
        desk,
        termLimited,
        role: game.phase === 'gameOver' ? player.role : null,
        facts: factsFor(player, game, away, termLimited),
        signFrom:
          live && desk.sign?.office === 'president' && !desk.sign.ghost
            ? travelTo(seats, id, previousPresident)
            : undefined,
        boxFrom: live && desk.box ? travelTo(seats, id, desk.box.from) : undefined,
      },
    ];
  });

  return (
    <div style={gaps}>
      <SeatedDefs />
      <ul aria-label="Players">
        {benches.map((bench) => (
          <li
            key={bench.id}
            style={tileVars(seats, bench.id) ?? undefined}
            className={cn('cam-label bench-tile', bench.isYou && '[--you:1.35]')}
          >
            <Seat bench={bench} sig={JSON.stringify(bench)} onPick={picking ? onPick : undefined} />
          </li>
        ))}
      </ul>
      {benches.map((bench) => {
        const record = !picks && !bench.isYou && !bench.cut;
        const role = bench.isYou && !bench.cut && onRole;
        const badge = !bench.cut && bench.role;
        if (!record && !role && !badge) return null;
        return (
          <div
            key={bench.id}
            style={tileVars(seats, bench.id) ?? undefined}
            className={cn(
              'cam-label bench-tile pointer-events-none z-[calc(100+var(--sy))]!',
              bench.isYou ? cn('[--you:1.35]', BENCH_H.you) : BENCH_H.other,
            )}
          >
            {record && (
              <button
                type="button"
                aria-label={`${bench.name}'s record`}
                aria-haspopup="dialog"
                onClick={() => setRecordId(bench.id)}
                className="pointer-events-auto absolute inset-0 rounded-card hover:bg-paper/5"
              />
            )}
            {role && (
              <button
                type="button"
                onClick={onRole}
                className="pointer-events-auto absolute top-[4.9em] left-1/2 grid size-11 -translate-1/2 place-items-center rounded-card"
              >
                <span className="sr-only">Your role</span>
              </button>
            )}
            {badge && (
              <span
                aria-hidden
                className="absolute top-[calc(100%+0.3em)] left-1/2 -translate-x-1/2"
              >
                <Badge kind={badge} className="w-max max-w-none shadow-card" />
              </span>
            )}
          </div>
        );
      })}
      {recordId && (
        <div className="pointer-events-auto">
          <PlayerRecord game={game} playerId={recordId} roster={roster} onClose={closeRecord} />
        </div>
      )}
    </div>
  );
}
